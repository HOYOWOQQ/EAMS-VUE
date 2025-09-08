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
          
          <!-- <div class="controls">
            <button class="btn btn-warning" @click="handleExport">
              📊 匯出課表
            </button>
          </div> -->
        </div>
        
        <div v-if="loading && !Object.keys(scheduleData).length" class="loading">
          <div class="loading-spinner"></div>
          <div>載入中...</div>
        </div>
        
        <!-- 課表顯示 - 移除點擊編輯功能 -->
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
                class="course-cell readonly-cell"
                :class="{ 'loading-cell': loading }"
              >
                <!-- 課程顯示區域 - 移除點擊事件 -->
                <div 
                  v-if="getCourseAtSlot(day, timeSlot)" 
                  class="course-info readonly-course"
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
                </div>
                <div v-else class="empty-cell readonly-empty">
                  -
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 教室資訊 -->
    <!-- <div class="room-info-section">
      <div class="section-header">
        <h2>🏫 教室資訊</h2>
      </div> -->

      <!-- 教室卡片網格 -->
      <!-- <div class="room-cards-container">
        <div 
          v-for="room in rooms" 
          :key="room.id" 
          class="room-info-card"
        > -->
          <!-- 教室標題 -->
          <!-- <div class="room-header">
            <div class="room-icon">🏫</div>
            <div class="room-title">
              <h3 class="room-name">{{ room.name }}</h3>
              <p class="room-location">{{ room.location }}</p>
            </div>
          </div> -->

          <!-- 教室資訊 -->
          <!-- <div class="room-details">
            <div class="detail-item">
              <span class="detail-icon">👥</span>
              <span class="detail-label">容量</span>
              <span class="detail-value">{{ room.capacity }} 人</span>
            </div>

            <div class="detail-item">
              <span class="detail-icon">📱</span>
              <span class="detail-label">設備</span>
              <span class="detail-value">{{ room.equipment }}</span>
            </div>

            <div class="detail-item">
              <span class="detail-icon">🕒</span>
              <span class="detail-label">狀態</span>
              <span class="detail-value">{{ room.status }}</span>
            </div>
          </div> -->

          <!-- 備註（如果有的話） -->
          <!-- <div v-if="room.remark" class="room-note">
            <p>{{ room.remark }}</p>
          </div>
        </div> -->
      <!-- </div> -->
    <!-- </div> -->
  </div>
</template>

<script setup>
import { onMounted, watch, ref } from 'vue'
import { useScheduleView } from '@/composables/course/useScheduleView'
import StatCard from '@/components/UI/StatCard.vue'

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

// 監聽 scheduleData 變化，進行調試
watch(scheduleData, (newData) => {
  console.log('📅 課表資料更新:', newData)
}, { deep: true })

// ===== 事件處理方法 =====

// 處理匯出
const handleExport = async () => {
  try {
    await exportSchedule('csv')
  } catch (err) {
    console.error('匯出失敗:', err)
  }
}

// 暴露方法給模板（如果需要）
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
  /* min-height: 100vh; */
}

.container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 20px;
}

.header {
  margin-bottom: 30px;
}

.header h1 {
  font-size: 28px;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 10px;
}

/* 控制按鈕區域 */
.controls {
  display: flex;
  gap: 12px;
  margin-bottom: 30px;
  flex-wrap: wrap;
  align-items: center;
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

/* 唯讀課表單元格樣式 */
.course-cell.readonly-cell {
  min-height: 80px;
  position: relative;
  cursor: default; /* 移除點擊游標 */
  transition: none; /* 移除 hover 效果 */
}

.course-cell.readonly-cell:hover {
  background-color: inherit; /* 移除 hover 效果 */
}

.course-cell.loading-cell {
  cursor: not-allowed;
  opacity: 0.6;
}

/* 唯讀課程資訊樣式 */
.course-info.readonly-course {
  background: #e3f2fd;
  border-radius: 8px;
  padding: 12px;
  margin: 4px;
  border-left: 4px solid #1976d2;
  font-size: 13px;
  line-height: 1.4;
  text-align: left;
  transition: none; /* 移除 hover 動畫 */
  cursor: default; /* 移除點擊游標 */
}

.course-info.readonly-course:hover {
  background: #e3f2fd; /* 保持原色不變 */
  transform: none; /* 移除放大效果 */
}

.course-name {
  font-weight: 600;
  color: #1565c0;
  margin-bottom: 4px;
}

.course-details {
  color: #666;
  font-size: 12px;
}

/* 唯讀空白單元格樣式 */
.empty-cell.readonly-empty {
  background: transparent;
  opacity: 0.3;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #9aa0a6;
  font-size: 18px;
  min-height: 80px;
  cursor: default; /* 移除點擊游標 */
}

.empty-cell.readonly-empty:hover {
  background-color: inherit; /* 移除 hover 效果 */
  opacity: 0.3; /* 保持原透明度 */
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

/* 教室資訊卡片樣式 */
.room-info-section {
  margin-top: 40px;
  background: white;
  border-radius: 16px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  overflow: hidden;
  max-width: 1400px;
  margin-left: auto;
  margin-right: auto;
}

.section-header {
  padding: 24px 32px;
  border-bottom: 1px solid #e8eaed;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
}

.section-header h2 {
  font-size: 24px;
  font-weight: 600;
  color: #1a1a1a;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.room-cards-container {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  padding: 24px;
}

.room-info-card {
  background: white;
  border: 2px solid #e8eaed;
  border-radius: 16px;
  padding: 24px;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.room-info-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #4285f4, #34a853, #fbbc04);
}

.room-info-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.12);
  border-color: #4285f4;
}

.room-header {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 24px;
}

.room-icon {
  font-size: 40px;
  background: #e8f0fe;
  padding: 12px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.room-title {
  flex: 1;
}

.room-name {
  font-size: 20px;
  font-weight: 700;
  color: #1a1a1a;
  margin: 0 0 4px 0;
}

.room-location {
  font-size: 14px;
  color: #5f6368;
  margin: 0;
  font-weight: 500;
}

.room-details {
  margin-bottom: 20px;
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid #f1f3f4;
}

.detail-item:last-child {
  border-bottom: none;
}

.detail-icon {
  font-size: 18px;
  width: 24px;
  text-align: center;
  flex-shrink: 0;
}

.detail-label {
  font-weight: 500;
  color: #5f6368;
  font-size: 14px;
  min-width: 60px;
}

.detail-value {
  font-weight: 600;
  color: #1a1a1a;
  font-size: 14px;
  flex: 1;
}

.room-note {
  margin-top: 16px;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 8px;
  border-left: 4px solid #4285f4;
}

.room-note p {
  margin: 0;
  font-size: 13px;
  color: #5f6368;
  line-height: 1.4;
  font-style: italic;
}

/* 響應式設計 */
@media (max-width: 1200px) {
  .room-cards-container {
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  }
}

@media (max-width: 768px) {
  .container {
    padding: 15px;
  }

  .room-cards-container {
    grid-template-columns: 1fr;
    gap: 16px;
    padding: 16px;
  }
  
  .room-info-card {
    padding: 20px;
  }
  
  .section-header {
    padding: 20px;
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }
  
  .controls {
    flex-direction: column;
    align-items: stretch;
  }

  .btn {
    justify-content: center;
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

  .course-info.readonly-course {
    padding: 8px;
    margin: 2px;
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
}

@media (max-width: 480px) {
  .room-cards-container {
    padding: 12px;
  }
  
  .room-info-card {
    padding: 16px;
  }
  
  .detail-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
    padding: 8px 0;
  }
  
  .detail-label {
    min-width: auto;
  }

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
}

/* 美化滾動條 */
.room-cards-container::-webkit-scrollbar {
  width: 8px;
}

.room-cards-container::-webkit-scrollbar-track {
  background: #f1f3f4;
  border-radius: 4px;
}

.room-cards-container::-webkit-scrollbar-thumb {
  background: #dadce0;
  border-radius: 4px;
}

.room-cards-container::-webkit-scrollbar-thumb:hover {
  background: #9aa0a6;
}

/* 卡片載入動畫 */
.room-info-card {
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

/* 平滑過渡 */
* {
  transition: color 0.2s ease, background-color 0.2s ease, border-color 0.2s ease;
}
</style>