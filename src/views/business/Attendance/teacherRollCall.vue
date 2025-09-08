<template>
  <div class="course-scheduling">
    <div class="container">
      <!-- 課程表 -->
      <div class="schedule-section">
        <div class="schedule-header">
          <div class="schedule-title-section">
            <h2>📅 週課表</h2>
            <div class="week-navigator">
              <!-- 上一週按鈕 -->
              <button 
                @click="goToPreviousWeek" 
                class="week-nav-btn"
                :disabled="loading"
              >
                ← 上一週
              </button>
              
              <!-- 當前週期顯示 -->
              <div class="current-week-display">
                {{ getCurrentWeekDateRange }}
              </div>
              
              <!-- 下一週按鈕 -->
              <button 
                @click="goToNextWeek" 
                class="week-nav-btn"
                :disabled="loading"
              >
                下一週 →
              </button>
            </div>
          </div>
          
          <!-- 篩選器區域 -->
          <div class="filter-section" v-if="currentUser">
            <div class="filter-row">
              <!-- 課程篩選 -->
              <div class="filter-group">
                <label class="filter-label">篩選課程：</label>
                <select 
                  v-model="selectedCourseId" 
                  @change="handleCourseChange"
                  class="filter-select"
                >
                  <option value="">所有課程</option>
                  <option 
                    v-for="course in courses" 
                    :key="course.id" 
                    :value="course.id"
                  >
                    {{ course.name }}
                  </option>
                </select>
              </div>

              <!-- 教室篩選 -->
              <div class="filter-group">
                <label class="filter-label">篩選教室：</label>
                <select 
                  v-model="selectedClassroomId" 
                  @change="handleClassroomChange"
                  class="filter-select"
                >
                  <option value="">所有教室</option>
                  <option 
                    v-for="room in rooms" 
                    :key="room.id" 
                    :value="room.id"
                  >
                    {{ room.name }}
                  </option>
                </select>
              </div>

              <!-- 清除篩選按鈕 -->
              <div class="filter-group" v-if="hasActiveFilters">
                <button 
                  @click="handleClearFilters"
                  class="btn btn-outline btn-sm"
                >
                  🗑️ 清除篩選
                </button>
              </div>
            </div>

            <!-- 當前篩選狀態顯示 -->
            <div v-if="hasActiveFilters" class="active-filters">
              <span class="filter-info-text">當前篩選：</span>
              <span v-if="filterParams.courseId" class="filter-tag">
                課程：{{ getCourseName(filterParams.courseId) }}
              </span>
              <span v-if="filterParams.roomId" class="filter-tag">
                教室：{{ getClassroomName(filterParams.roomId) }}
              </span>
            </div>
          </div>

          <div v-if="error" class="error-message">
            {{ error }}
          </div>
          
          <!-- 快速點名按鈕 - 改為提示 -->
          <div class="quick-actions">
            <div class="instruction-text">
              點擊課表中的「📋 點名」按鈕開始點名
            </div>
          </div>
        </div>
        
        <div v-if="loading && !Object.keys(scheduleData).length" class="loading">
          <div class="loading-spinner"></div>
          <div>載入中...</div>
        </div>
        
        <!-- 課表顯示 - 增加點名功能 -->
        <table v-else class="schedule-table">
          <thead>
            <tr>
              <th>時間</th>
              <th v-for="day in daysOfWeek" :key="day">{{ day }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="timeSlot in timeSlots" :key="timeSlot">
              <td>{{ timeSlot }}</td>
              <td 
                v-for="day in daysOfWeek" 
                :key="`${day}-${timeSlot}`" 
                class="course-cell interactive-cell"
                :class="{ 'loading-cell': loading }"
              >
                <!-- 課程顯示區域 - 添加點名功能 -->
                <div 
                  v-if="getCourseAtSlot(day, timeSlot)" 
                  class="course-info interactive-course"
                  @click="handleCourseClick(getCourseAtSlot(day, timeSlot))"
                >
                  <div class="course-name">
                    {{ getCourseName(getCourseAtSlot(day, timeSlot).courseId) }}
                  </div>
                  <div class="course-details">
                    教室: {{ getCourseAtSlot(day, timeSlot).classroomId }}
                    <br>科目: {{ getSubjectNameById(getCourseAtSlot(day, timeSlot).subjectId) }}
                    <br>教師: {{ getTeacherName(getCourseAtSlot(day, timeSlot).teacherId) }}
                    <br>日期: {{ getCourseAtSlot(day, timeSlot).lessonDate }}
                  </div>
                  
                  <!-- 點名按鈕區域 -->
                  <div class="course-actions">
                    <!-- 判斷是否為今日課程 -->
                    <button
                      v-if="isTodayCourse(getCourseAtSlot(day, timeSlot))"
                      @click="handleAttendanceClick(getCourseAtSlot(day, timeSlot))"
                      class="attendance-btn today-course"
                      :disabled="loading"
                    >
                      📋 點名
                    </button>
                    <button
                      v-else-if="isPastCourse(getCourseAtSlot(day, timeSlot))"
                      @click="handleAttendanceClick(getCourseAtSlot(day, timeSlot))"
                      class="attendance-btn past-course"
                      :disabled="loading"
                    >
                      📊 查看記錄
                    </button>
                    <button
                      v-else
                      class="attendance-btn future-course"
                      disabled
                    >
                      ⏰ 未開始
                    </button>
                  </div>
                </div>
                <div v-else class="empty-cell interactive-empty">
                  -
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 點名界面 -->
      <div v-if="selectedCourseSchedule" class="attendance-section">
        <div class="attendance-header">
          <div class="attendance-title-section">
            <h2>📋 {{ getCourseName(selectedCourseSchedule.courseId) }} - 學生點名</h2>
            <button @click="closeAttendance" class="close-btn">
              ✕ 關閉
            </button>
          </div>
          
          <div class="course-info-banner">
            <div class="course-info-item">
              <span class="info-label">日期:</span>
              <span>{{ selectedCourseSchedule.lessonDate }}</span>
            </div>
            <div class="course-info-item">
              <span class="info-label">教室:</span>
              <span>{{ selectedCourseSchedule.classroomId }}</span>
            </div>
            <div class="course-info-item">
              <span class="info-label">教師:</span>
              <span>{{ getTeacherName(selectedCourseSchedule.teacherId) }}</span>
            </div>
          </div>
        </div>

        <div class="attendance-content">
          <!-- 工具列與圖例 -->
          <div class="toolbar">
            <div class="legend">
              <span class="legend-item att">出席</span>
              <span class="legend-item abs">缺席</span>
              <span class="legend-item lea">請假</span>
              <span class="legend-item unm">未點名</span>
            </div>
            <div class="actions">
              <button @click="markAllAttend" class="btn btn-primary btn-sm">
                一鍵標記為出席
              </button>
              <button @click="clearAll" class="btn btn-secondary btn-sm">
                全部設為未點名
              </button>
            </div>
          </div>

          <div v-if="isLoadingStudents" class="loading">
            <div class="loading-spinner"></div>
            <div>載入學生名單中...</div>
          </div>

          <div v-else-if="students.length === 0" class="empty-state">
            <div class="empty-icon">👥</div>
            <h3>無學生資料</h3>
            <p>此課程目前沒有學生名單，請聯繫管理員確認課程設定</p>
          </div>

          <div v-else class="seating-wrapper">
            <div
              class="seat-grid"
              :style="{
                gridTemplateColumns: `repeat(${gridCols}, minmax(120px, 1fr))`,
              }"
            >
              <div
                v-for="seat in seatsFlatten"
                :key="seat.key"
                class="seat"
                :class="seatClass(seat.student?.status)"
              >
                <template v-if="seat.student">
                  <div class="seat-top">
                    <span class="seat-no" v-if="seat.student.seatNumber">
                      #{{ seat.student.seatNumber }}
                    </span>
                  </div>

                  <div class="seat-name" :title="seat.student.studentName">
                    {{ seat.student.studentName }}
                  </div>

                  <div class="seat-select">
                    <select
                      v-model="seat.student.status"
                      class="status-select"
                    >
                      <option
                        v-for="option in statusOptions"
                        :key="option.value"
                        :value="option.value"
                      >
                        {{ option.label }}
                      </option>
                    </select>
                  </div>
                </template>

                <template v-else>
                  <div class="seat-empty">空位</div>
                </template>
              </div>
            </div>

            <p class="hint">提示：用下拉選單選擇「出席／缺席／請假／未點名」。</p>

            <div class="submit-btn">
              <button @click="submitRollCall" class="btn btn-primary">
                📝 確認送出
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, watch, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useScheduleView } from '@/composables/course/useScheduleView'
import axios from 'axios'
import { API_BASE_URL } from '@/config/api'

// 路由器
const router = useRouter()

/* ======================== axios設定 (點名功能需要) ======================== */
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: false,
  headers: { "Content-Type": "application/json" },
});
api.interceptors.request.use((cfg) => {
  const token =
    localStorage.getItem("accessToken") || localStorage.getItem("jwtToken");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) router.push("/login");
    return Promise.reject(err);
  }
);

/* ======================== API 路徑 ======================== */
const API_ROLLCALL_LIST = "/api/attendance/rollcall/list"; // GET ?courseScheduleId=xx
const API_ROLLCALL_SUBMIT = "/api/attendance/rollcall"; // POST

// 使用 composable - 查詢版本
const {
  // 狀態
  loading,
  error,
  statistics,
  scheduleData,
  rooms,
  courses,
  
  // 常數
  daysOfWeek,
  timeSlots,
  
  // 方法
  exportSchedule,
  refreshAllData,
  initializeData,
  getCurrentWeekDateRange,
  goToPreviousWeek,
  goToNextWeek,
  getCourseAtSlot,
  getCourseName,
  getTeacherName,
  getClassroomName,
  getSubjectNameById,
  clearFilters,
  setCourseFilter,
  setClassroomFilter,
  getUserRoleText,
  getUserRoleIcon,
  currentUser,
  hasActiveFilters,
  filterParams
} = useScheduleView()

// 組件掛載時初始化數據
onMounted(async () => {
  console.log('🚀 CourseScheduleView 組件掛載')
  await initializeData()
  
  // 調試：查看載入的資料
  console.log('📊 載入的資料:', {
    scheduleData: scheduleData.value,
    courses: courses.value,
    rooms: rooms.value
  })
})

// 課表選擇器
const selectedCourseId = ref('')
const selectedClassroomId = ref('')

/* ======================== 點名功能狀態 ======================== */
const selectedCourseSchedule = ref(null) // 選中的課程
const students = ref([]) // 學生名單
const isLoadingStudents = ref(false)
const selectedCourseScheduleId = ref('')

/* ======================== 出缺勤常數 + 下拉選項 ======================== */
const STATUS = {
  ATTEND: "ATTEND",
  ABSENT: "ABSENT", 
  LEAVE: "LEAVE",
  UNMARKED: "UNMARKED",
};

const statusOptions = [
  { label: "出席", value: STATUS.ATTEND },
  { label: "缺席", value: STATUS.ABSENT },
  { label: "請假", value: STATUS.LEAVE },
  { label: "未點名", value: STATUS.UNMARKED },
];

const seatClass = (status) => {
  return status === STATUS.ATTEND
    ? "attend"
    : status === STATUS.ABSENT
    ? "absent"
    : status === STATUS.LEAVE
    ? "leave"
    : "unmarked";
};

// 處理篩選變化
const handleCourseChange = () => {
  setCourseFilter(selectedCourseId.value)
}

const handleClassroomChange = () => {
  setClassroomFilter(selectedClassroomId.value)
}

const handleClearFilters = () => {
  selectedCourseId.value = ''
  selectedClassroomId.value = ''
  clearFilters()
}

// ===== 點名相關功能 =====
const API_TODAY_SCHEDULES = "/api/attendance/todaySchedules";

// 點名專用錯誤處理
const attendanceError = (e) => {
  attendanceError.value = typeof e === "string" ? e : e?.response?.data || e?.message || "發生錯誤";
};
const clearAttendanceError = () => (attendanceError.value = "");

// 課程標籤格式化
const courseLabel = (cs) =>
  `${cs.courseName}（${cs.lessonDate} 第${cs.periodStart}-${cs.periodEnd}節｜週${cs.weekdayText}）`;


const fetchTodaySchedules = () => api.get(API_TODAY_SCHEDULES);
const fetchRollCallStudents = (courseScheduleId) =>
  api.get(API_ROLLCALL_LIST, { params: { courseScheduleId } });
const submitRollCallData = (data) => api.post(API_ROLLCALL_SUBMIT, data);

const loadCourses = async () => {
  isLoadingCourses.value = true;
  clearAttendanceError();
  try {
    const res = await fetchTodaySchedules();
    if (typeof res.data === "string" && res.data.includes("<!DOCTYPE html")) {
      throw new Error("未登入或 API 回傳錯誤頁面");
    }
    courseOptions.value = (res.data || []).map((cs) => ({
      label: courseLabel(cs),
      value: String(cs.id),
    }));
  } catch (e) {
    setAttendanceError(e);
    courseOptions.value = [];
  } finally {
    isLoadingCourses.value = false;
  }
};

// 在 Vue 組件的 <script setup> 中添加：

// 關閉點名界面
const closeAttendance = () => {
  selectedCourseSchedule.value = null
  selectedCourseScheduleId.value = ''
  students.value = []
}

// 一鍵標記出席
const markAllAttend = () => {
  students.value.forEach(student => {
    student.status = STATUS.ATTEND
  })
}

// 全部設為未點名
const clearAll = () => {
  students.value.forEach(student => {
    student.status = STATUS.UNMARKED
  })
}

// 提交點名
const submitRollCall = async () => {
  try {
    const rollCallMap = {}
    students.value.forEach(student => {
      rollCallMap[student.id] = student.status
    })
    
    await submitRollCallData({
      courseScheduleId: Number(selectedCourseScheduleId.value),
      rollCallMap
    })
    
    alert('點名提交成功！')
    closeAttendance()
  } catch (error) {
    console.error('提交點名失敗:', error)
    alert('提交失敗，請重試')
  }
}

// 修正 loadStudents 函數
const loadStudents = async (scheduleId) => {
  if (!scheduleId) return
  isLoadingStudents.value = true
  
  try {
    const res = await fetchRollCallStudents(scheduleId)
    students.value = (res.data || []).map(student => ({
      ...student,
      status: student.status || STATUS.UNMARKED
    }))
  } catch (error) {
    console.error('載入學生名單失敗:', error)
    students.value = []
  } finally {
    isLoadingStudents.value = false
  }
}

// 判斷是否為今日課程
const isTodayCourse = (courseSchedule) => {
  if (!courseSchedule?.lessonDate) return false
  const today = new Date().toISOString().split('T')[0]
  return courseSchedule.lessonDate === today
}

// 判斷是否為過去課程
const isPastCourse = (courseSchedule) => {
  if (!courseSchedule?.lessonDate) return false
  const today = new Date().toISOString().split('T')[0]
  return courseSchedule.lessonDate < today
}

// 處理課程卡片點擊（主要進入點名的方式）
const handleCourseClick = async (courseSchedule) => {
  console.log('點擊課程卡片:', courseSchedule)
  
  // 根據API資料結構，使用 id 作為 courseScheduleId
  const courseScheduleId = courseSchedule.id
  
  if (isTodayCourse(courseSchedule)) {
    // 今日課程 - 在本頁面顯示點名界面
    selectedCourseSchedule.value = courseSchedule
    selectedCourseScheduleId.value = String(courseScheduleId)
    await loadStudents(courseScheduleId)
  } else if (isPastCourse(courseSchedule)) {
    // 過去課程 - 提示查看記錄
    alert('此課程已結束，請前往出席記錄頁面查看')
  } else {
    // 未來課程 - 提示用戶
    alert('此課程尚未開始，無法進行點名')
  }
}

// 處理點名按鈕點擊（額外的快速操作）
const handleAttendanceClick = async (courseSchedule) => {
  console.log('點擊點名按鈕:', courseSchedule)
  
  // 使用與卡片點擊相同的邏輯
  await handleCourseClick(courseSchedule)
}

/* ======================== 座位圖計算 ======================== */
const DEFAULT_COLS = 6;

const hasRowCol = computed(() =>
  students.value.some(
    (s) => Number.isInteger(s.seatRow) && Number.isInteger(s.seatCol)
  )
);

const hasSeatNo = computed(
  () =>
    !hasRowCol.value &&
    students.value.some((s) => Number.isInteger(s.seatNumber))
);

const gridCols = computed(() => {
  if (hasRowCol.value) {
    const maxCol = Math.max(
      ...students.value
        .filter((s) => Number.isInteger(s.seatCol))
        .map((s) => s.seatCol)
    );
    return Math.max(1, maxCol || DEFAULT_COLS);
  }
  return DEFAULT_COLS;
});

const seatsFlatten = computed(() => {
  if (students.value.length === 0) return [];

  if (hasRowCol.value) {
    const maxRow = Math.max(
      ...students.value
        .filter((s) => Number.isInteger(s.seatRow))
        .map((s) => s.seatRow)
    );
    const maxCol = gridCols.value;

    const matrix = [];
    for (let r = 1; r <= maxRow; r++) {
      for (let c = 1; c <= maxCol; c++) {
        const found = students.value.find(
          (s) => s.seatRow === r && s.seatCol === c
        );
        matrix.push({
          key: `r${r}c${c}`,
          student: found || null,
          row: r,
          col: c,
        });
      }
    }
    return matrix;
  }

  const sorted = [...students.value].sort((a, b) => {
    if (hasSeatNo.value) return (a.seatNumber || 9999) - (b.seatNumber || 9999);
    const an = (a.studentName || "").localeCompare(b.studentName || "");
    return an !== 0 ? an : (a._idx || 0) - (b._idx || 0);
  });

  return sorted.map((s, i) => ({
    key: `idx-${i + 1}`,
    student: s,
    row: Math.floor(i / DEFAULT_COLS) + 1,
    col: (i % DEFAULT_COLS) + 1,
  }));
});

// 移除導向相關函數，只保留必要的功能
// 暴露方法給模板
defineExpose({
  refreshAllData,
  exportSchedule
})
</script>

<style scoped>
.course-scheduling {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background-color: #f8f9fa;
  color: #333;
  line-height: 1.6;
}

.container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 20px;
}

/* 控制按鈕區域 */
.quick-actions {
  display: flex;
  gap: 12px;
  align-items: center;
}

.instruction-text {
  background: #e8f0fe;
  color: #1565c0;
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  border: 1px solid #bbdefb;
}

.btn {
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background: #4285f4;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #3367d6;
  transform: translateY(-1px);
}

.btn-warning {
  background: #fbbc04;
  color: #333;
}

.btn-warning:hover:not(:disabled) {
  background: #f9ab00;
}

.btn-secondary {
  background: #f8f9fa;
  color: #5f6368;
  border: 1px solid #dadce0;
}

.btn-secondary:hover:not(:disabled) {
  background: #e8eaed;
}

.btn-outline {
  background: transparent;
  border: 2px solid #dadce0;
  color: #5f6368;
  padding: 10px 20px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-outline:hover {
  background: #f8f9fa;
  border-color: #4285f4;
  color: #4285f4;
}

.btn-sm {
  padding: 6px 12px;
  font-size: 12px;
}

/* 錯誤信息 */
.error-message {
  color: #ea4335;
  font-size: 14px;
  padding: 8px 12px;
  background: #fce8e6;
  border-radius: 6px;
  margin-left: auto;
}

/* 課程表樣式 */
.schedule-section {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  overflow: hidden;
}

.schedule-header {
  padding: 24px;
  border-bottom: 1px solid #e8eaed;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.schedule-title-section {
  display: flex;
  align-items: center;
  gap: 24px;
  flex-wrap: wrap;
}

.schedule-header h2 {
  font-size: 20px;
  font-weight: 600;
  color: #1a1a1a;
}

.schedule-table {
  width: 100%;
  border-collapse: collapse;
}

.schedule-table th,
.schedule-table td {
  padding: 16px 12px;
  text-align: center;
  border-bottom: 1px solid #e8eaed;
  vertical-align: middle;
}

.schedule-table th {
  background: #f8f9fa;
  font-weight: 600;
  color: #5f6368;
  font-size: 14px;
  position: sticky;
  top: 0;
  z-index: 10;
}

.schedule-table th:first-child {
  text-align: left;
  padding-left: 24px;
  background: #f8f9fa;
}

.schedule-table td:first-child {
  text-align: left;
  padding-left: 24px;
  font-weight: 600;
  color: #5f6368;
  background: #fafbfc;
}

/* 互動式課表單元格樣式 */
.course-cell.interactive-cell {
  min-height: 120px; /* 增加高度以容納按鈕 */
  position: relative;
  transition: background-color 0.2s ease;
}

.course-cell.interactive-cell:hover {
  background-color: #f8f9fa;
}

.course-cell.loading-cell {
  cursor: not-allowed;
  opacity: 0.6;
}

/* 互動式課程資訊樣式 */
.course-info.interactive-course {
  background: #e3f2fd;
  border-radius: 8px;
  padding: 12px;
  margin: 4px;
  border-left: 4px solid #1976d2;
  font-size: 13px;
  line-height: 1.4;
  text-align: left;
  transition: all 0.2s ease;
  cursor: pointer;
  position: relative;
}

.course-info.interactive-course:hover {
  background: #e1f5fe;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.course-info.interactive-course:hover .click-hint {
  opacity: 1;
}

.course-name {
  font-weight: 600;
  color: #1565c0;
  margin-bottom: 4px;
}

.course-details {
  color: #666;
  font-size: 12px;
  margin-bottom: 8px;
}

/* 課程操作按鈕區域 */
.course-actions {
  display: flex;
  justify-content: center;
  margin-top: 8px;
  margin-bottom: 4px;
}

/* 點擊提示 */
.click-hint {
  position: absolute;
  bottom: 4px;
  right: 6px;
  font-size: 10px;
  color: #1976d2;
  opacity: 0;
  transition: opacity 0.2s ease;
  background: rgba(255, 255, 255, 0.9);
  padding: 2px 4px;
  border-radius: 3px;
}

.attendance-btn {
  padding: 4px 8px;
  border: none;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 70px;
  justify-content: center;
}

.attendance-btn:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

/* 今日課程點名按鈕 */
.attendance-btn.today-course {
  background: #34a853;
  color: white;
  border: 1px solid #34a853;
}

.attendance-btn.today-course:hover:not(:disabled) {
  background: #2e7d47;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(52, 168, 83, 0.3);
}

/* 過去課程記錄按鈕 */
.attendance-btn.past-course {
  background: #fbbc04;
  color: #333;
  border: 1px solid #fbbc04;
}

.attendance-btn.past-course:hover:not(:disabled) {
  background: #f9ab00;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(251, 188, 4, 0.3);
}

/* 未來課程按鈕 */
.attendance-btn.future-course {
  background: #f1f3f4;
  color: #5f6368;
  border: 1px solid #dadce0;
}

/* 互動式空白單元格樣式 */
.empty-cell.interactive-empty {
  background: transparent;
  opacity: 0.3;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #9aa0a6;
  font-size: 18px;
  min-height: 120px;
  cursor: default;
  transition: opacity 0.2s ease;
}

.empty-cell.interactive-empty:hover {
  opacity: 0.5;
}

/* 加載狀態 */
.loading {
  text-align: center;
  padding: 40px;
  color: #9aa0a6;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #4285f4;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 16px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 週期導航器樣式 */
.week-navigator {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 8px 16px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e8eaed;
}

.week-nav-btn {
  padding: 8px 16px;
  border: 1px solid #dadce0;
  border-radius: 6px;
  background: white;
  color: #5f6368;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
  min-width: 80px;
}

.week-nav-btn:hover:not(:disabled) {
  background: #4285f4;
  border-color: #4285f4;
  color: white;
  transform: translateY(-1px);
}

.week-nav-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  background: #f5f5f5;
}

.current-week-display {
  font-size: 16px;
  font-weight: 600;
  color: #1a1a1a;
  padding: 8px 16px;
  background: white;
  border-radius: 6px;
  border: 1px solid #dadce0;
  min-width: 120px;
  text-align: center;
}

/* 篩選區域樣式 */
.filter-section {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 16px;
  margin: 16px 0;
  border: 1px solid #e8eaed;
}

.filter-row {
  display: flex;
  gap: 16px;
  align-items: center;
  flex-wrap: wrap;
}

.filter-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.filter-label {
  font-size: 14px;
  color: #5f6368;
  font-weight: 500;
  white-space: nowrap;
}

.filter-select {
  padding: 6px 12px;
  border: 1px solid #dadce0;
  border-radius: 4px;
  background: white;
  font-size: 14px;
  min-width: 150px;
}

.filter-select:focus {
  outline: none;
  border-color: #4285f4;
}

.active-filters {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #e8eaed;
}

.filter-info-text {
  font-size: 13px;
  color: #5f6368;
  font-weight: 500;
}

.filter-tag {
  background: #e8f0fe;
  color: #1967d2;
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
  margin-left: 8px;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .container {
    padding: 15px;
  }

  .schedule-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .schedule-table {
    font-size: 12px;
  }

  .schedule-table th,
  .schedule-table td {
    padding: 8px 6px;
  }

  .course-info.interactive-course {
    padding: 8px;
    margin: 2px;
  }

  .attendance-btn {
    font-size: 10px;
    padding: 3px 6px;
    min-width: 60px;
  }

  .week-navigator {
    flex-wrap: wrap;
    justify-content: center;
    gap: 12px;
  }
  
  .week-nav-btn {
    font-size: 13px;
    padding: 6px 12px;
    min-width: 70px;
  }
  
  .current-week-display {
    order: -1;
    width: 100%;
    margin-bottom: 8px;
  }

  .filter-row {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }

  .filter-group {
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }

  .filter-select {
    width: 100%;
    min-width: auto;
  }

  .quick-actions {
    width: 100%;
    justify-content: center;
  }
}

@media (max-width: 480px) {
  .week-navigator {
    padding: 6px 12px;
  }
  
  .week-nav-btn {
    font-size: 12px;
    padding: 5px 10px;
    min-width: 60px;
  }
  
  .current-week-display {
    font-size: 14px;
    padding: 6px 12px;
  }

  .course-actions {
    margin-top: 6px;
  }
}

/* 美化滾動條 */
*::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

*::-webkit-scrollbar-track {
  background: #f1f3f4;
  border-radius: 4px;
}

*::-webkit-scrollbar-thumb {
  background: #dadce0;
  border-radius: 4px;
}

*::-webkit-scrollbar-thumb:hover {
  background: #9aa0a6;
}

/* 卡片載入動畫 */
.course-info.interactive-course {
  animation: fadeInUp 0.5s ease-out;
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 按鈕點擊效果 */
.attendance-btn:active {
  transform: scale(0.95);
}

/* 平滑過渡 */
* {
  transition: color 0.2s ease, background-color 0.2s ease, border-color 0.2s ease;
}

/* 點名界面樣式 */
.attendance-section {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  overflow: hidden;
  margin-top: 20px;
}

.attendance-header {
  padding: 24px;
  border-bottom: 1px solid #e8eaed;
  background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
}

.attendance-title-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.attendance-title-section h2 {
  font-size: 18px;
  font-weight: 600;
  color: #1565c0;
  margin: 0;
}

.close-btn {
  background: #f44336;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.close-btn:hover {
  background: #d32f2f;
}

.course-info-banner {
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
}

.course-info-item {
  display: flex;
  gap: 8px;
  align-items: center;
}

.info-label {
  font-weight: 600;
  color: #1565c0;
}

.attendance-content {
  padding: 24px;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 20px;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 8px;
}

.legend {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.legend-item {
  display: inline-block;
  padding: 6px 10px;
  border-radius: 999px;
  font-size: 14px;
  border: 1px solid #e5e7eb;
}

.legend-item.lea {
  background: #e8f5e9;
  color: #1b5e20;
}

.legend-item.abs {
  background: #ffebee;
  color: #b71c1c;
}

.legend-item.att {
  background: #e3f2fd;
  color: #0d47a1;
}

.legend-item.unm {
  background: #f3f4f6;
  color: #374151;
}

.actions {
  display: flex;
  gap: 8px;
}

.seating-wrapper {
  margin-top: 16px;
}

.seat-grid {
  display: grid;
  gap: 12px;
  margin-bottom: 16px;
}

.seat {
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 12px;
  background: #ffffff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  min-height: 90px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transition: transform 0.08s ease, box-shadow 0.08s ease, border-color 0.08s ease;
}

.seat:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
}

.seat.leave {
  border-color: #81c784;
  background: #f1f8e9;
}

.seat.absent {
  border-color: #e57373;
  background: #ffebee;
}

.seat.attend {
  border-color: #64b5f6;
  background: #e3f2fd;
}

.seat.unmarked {
  border-color: #e5e7eb;
  background: #ffffff;
}

.seat-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.seat-no {
  font-size: 12px;
  color: #6b7280;
}

.seat-name {
  font-weight: 600;
  color: #111827;
  line-height: 1.2;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin: 8px 0;
  text-align: center;
}

.seat-empty {
  text-align: center;
  color: #9ca3af;
  font-size: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.seat-select {
  margin-top: 8px;
}

.status-select {
  width: 100%;
  padding: 4px 6px;
  border: 1px solid #dadce0;
  border-radius: 4px;
  background: white;
  font-size: 12px;
}

.status-select:focus {
  outline: none;
  border-color: #4285f4;
}

.hint {
  margin: 16px 0;
  color: #6b7280;
  font-size: 14px;
  text-align: center;
}

.submit-btn {
  text-align: center;
  margin-top: 20px;
}

.empty-state {
  text-align: center;
  padding: 40px 20px;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.empty-state h3 {
  color: #374151;
  margin-bottom: 8px;
}

.empty-state p {
  color: #6b7280;
  margin-bottom: 24px;
}

/* 響應式設計 - 點名界面 */
@media (max-width: 768px) {
  .attendance-title-section {
    flex-direction: column;
    gap: 12px;
    align-items: flex-start;
  }

  .course-info-banner {
    flex-direction: column;
    gap: 12px;
  }

  .attendance-content {
    padding: 16px;
  }

  .toolbar {
    flex-direction: column;
    align-items: stretch;
    gap: 16px;
  }

  .legend {
    justify-content: center;
  }

  .actions {
    justify-content: center;
    flex-wrap: wrap;
  }

  .seat-grid {
    gap: 8px;
  }

  .seat {
    padding: 10px;
    min-height: 80px;
  }
}
</style>