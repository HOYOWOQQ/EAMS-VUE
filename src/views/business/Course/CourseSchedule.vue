<template>
  <div class="course-scheduling">
    <div class="container">
      

      <!-- 統計卡片 -->
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 24px;">
        <StatCard :value=" statistics.totalCourses " label="總堂數" color="blue" />
        <StatCard :value="statistics.activeTeachers" label="上課老師數" color="green" />
        <StatCard :value="statistics.roomUsageRate" label="教室使用率" color="red" />
      </div>

     
     

      <!-- 课程表 -->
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
              <!-- ⭐ 簡化的篩選器區域 -->
          <div class="filter-section" v-if="currentUser">
            <!-- <div class="filter-info">
              <span class="current-user">
                {{ getUserRoleIcon }} {{ currentUser.name }}
                <span class="user-role">({{ getUserRoleText }})</span>
              </span>
            </div>
             -->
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
          <div class="controls">
              <button class="btn btn-primary" @click="toggleForm">
                ➕ 新增課程
              </button>
              <!-- <button class="btn btn-success" @click="handleRefresh" :disabled="loading">
                <span v-if="loading">載入中...</span>
                <span v-else>🔄 重新整理</span>
              </button> -->
              <button class="btn btn-warning" @click="handleExport">
                📊 匯出課表
              </button>
            </div>
        </div>
        <div v-if="loading && !Object.keys(scheduleData).length" class="loading">
          <div class="loading-spinner"></div>
          <div>載入中...</div>
        </div>
        <!-- ⭐ 修改課表顯示邏輯 -->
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
                class="course-cell" 
                @click="handleCellClick(day, timeSlot)"
                :class="{ 'loading-cell': loading }"
              >
                <!-- ⭐ 修改課程顯示邏輯，根據實際資料結構 -->
                <div 
                  v-if="getCourseAtSlot(day, timeSlot)" 
                  class="course-info"
                >
                  <div class="course-name">
                    {{ getCourseName(getCourseAtSlot(day, timeSlot).courseId)}}
                  </div>
                  <div class="course-details">
                    教室: {{ getCourseAtSlot(day, timeSlot).classroomId }}
                    <br>科目: {{ getSubjectNameById(getCourseAtSlot(day, timeSlot).subjectId) }}
                    <br>教師: {{ getTeacherName(getCourseAtSlot(day, timeSlot).teacherId) }}
                    <br>日期: {{ getCourseAtSlot(day, timeSlot).lessonDate }}
                    
                  </div>
                </div>
                <div v-else class="empty-cell" :class="{ disabled: loading }">
                  +
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>


    <!-- 教室資訊 -->
     <!-- 教室資訊卡片區域 -->
  <div class="room-info-section">
    <div class="section-header">
      <h2>🏫 教室資訊</h2>
      <div class="section-actions">
        <!-- <button class="btn btn-outline" @click="refreshRoomInfo">
          🔄 更新教室資訊
        </button> -->
      </div>
    </div>

    <!-- 教室卡片網格 -->
    <div class="room-cards-container">
      <div 
        v-for="room in rooms" 
        :key="room.id" 
        class="room-info-card"
      >
        <!-- 教室標題 -->
        <div class="room-header">
          <div class="room-icon">🏫</div>
          <div class="room-title">
            <h3 class="room-name">{{ room.name }}</h3>
            <p class="room-location">{{ room.location }}</p>
          </div>
        </div>

        <!-- 教室資訊 -->
        <div class="room-details">
          <div class="detail-item">
            <span class="detail-icon">👥</span>
            <span class="detail-label">容量</span>
            <span class="detail-value">{{ room.capacity }} 人</span>
          </div>

          <!-- <div class="detail-item">
            <span class="detail-icon">📱</span>
            <span class="detail-label">設備</span>
            <span class="detail-value">{{ room.equipment }}</span>
          </div> -->

          <div class="detail-item">
            <span class="detail-icon">🕐</span>
            <span class="detail-label">狀態</span>
            <span class="detail-value">{{ room.status }}</span>
          </div>
        </div>

        <!-- 可用設備標籤
        <div class="equipment-tags">
          <span 
            v-for="equipment in room.equipment" 
            :key="equipment"
            class="equipment-chip"
          >
            {{ equipment }}
          </span>
        </div> -->

        <!-- 備註（如果有的話） -->
        <div v-if="room.remark" class="room-note">
          <p>{{ room.remark }}</p>
        </div>
      </div>
    </div>
  </div>

    <!-- 新增課程彈窗 -->
   <!-- 新增課程彈窗 - 只修改表單部分 -->
  <transition name="modal">
    <div v-if="showForm" class="modal-overlay" @click="closeModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h3 class="modal-title">➕ 新增課程</h3>
          <button @click="closeModal" class="modal-close">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        
        <div class="modal-body">
          <form @submit.prevent="handleAddCourse" class="modal-form">
            <div class="form-grid">
              <!-- ⭐ 課程名稱 (第一步) -->
              <div class="form-group">
                <label class="form-label">課程名稱 *</label>
                <select 
                  v-model="newCourse.courseId" 
                  required 
                  :disabled="loading" 
                  class="form-select"
                >
                  <option value="">請選擇課程</option>
                  <option 
                    v-for="course in courses" 
                    :key="course.id" 
                    :value="course.name"
                  >
                    {{ course.name }} 
                  </option>
                </select>
              </div>
              
             <!-- ⭐ 科目 (第二步 - API 動態獲取) -->
  <div class="form-group">
    <label class="form-label">
      科目 *
      <span v-if="subjectsLoading" class="loading-indicator">載入中...</span>
    </label>
    <select 
      v-model="newCourse.subject" 
      required 
      :disabled="loading || !newCourse.courseId || subjectsLoading" 
      class="form-select"
    >
      <option value="">
        {{ !newCourse.courseId ? '請先選擇課程' : 
           subjectsLoading ? '載入科目中...' : '請選擇科目' }}
      </option>
      <!-- ⭐ 修正：使用科目的 id 作為 value -->
      <option 
        v-for="subject in filteredSubjects" 
        :key="subject.id" 
        :value="subject.id"
      >
        {{ subject.name }}
      </option>
    </select>
    <!-- 提示文字 -->
    <small v-if="!newCourse.courseId" class="form-hint">
      請先選擇課程才能選擇科目
    </small>
    <small v-else-if="!subjectsLoading && filteredSubjects.length === 0 && newCourse.courseId" class="form-hint warning">
      該課程暫無可選科目
    </small>
  </div>
  
  <!-- ⭐ 授課教師 (第三步 - API 動態獲取) -->
  <div class="form-group">
    <label class="form-label">
      授課教師 *
      <span v-if="teachersLoading" class="loading-indicator">載入中...</span>
    </label>
    <select 
      v-model="newCourse.teacher" 
      required 
      :disabled="loading || !newCourse.subject || teachersLoading" 
      class="form-select"
    >
      <option value="">
        {{ !newCourse.subject ? '請先選擇科目' : 
           teachersLoading ? '載入老師中...' : '請選擇教師' }}
      </option>
      <!-- ⭐ 可以選擇使用老師的 id 或 name，根據你的需求 -->
      <option 
        v-for="teacher in filteredTeachers" 
        :key="teacher.id" 
        :value="teacher.id" 
      >
        {{ teacher.name }} 
      </option>
    </select>
    <!-- 提示文字 -->
    <small v-if="!newCourse.subject" class="form-hint">
      請先選擇科目才能選擇老師
    </small>
    <small v-else-if="!teachersLoading && filteredTeachers.length === 0 && newCourse.subject" class="form-hint warning">
      該科目暫無可選老師
    </small>
  </div>
              
              <!-- ⭐ 教室 (保持原樣) -->
              <div class="form-group">
                <label class="form-label">教室 *</label>
                <select v-model="newCourse.room" required :disabled="loading" class="form-select">
                  <option value="">請選擇教室</option>
                  <option 
                    v-for="room in rooms" 
                    :key="room.id" 
                    :value="room.name"
                  >
                    {{ room.name }} ({{ room.capacity }}人)
                  </option>
                </select>
              </div>
              
              <!-- ⭐ 星期 (保持原樣) -->
              <div class="form-group">
                <label class="form-label">星期 *</label>
                <select v-model="newCourse.dayOfWeek" required :disabled="loading" class="form-select">
                  <option value="">請選擇星期</option>
                  <option 
                    v-for="day in daysOfWeek" 
                    :key="day" 
                    :value="day"
                  >
                    {{ day }}
                  </option>
                </select>
              </div>
              
              <!-- ⭐ 上課時間 (保持原樣) -->
              <div class="form-group">
                <label class="form-label">上課時間 *</label>
                <select v-model="newCourse.timeSlot" required :disabled="loading" class="form-select">
                  <option value="">請選擇時間</option>
                  <option 
                    v-for="slot in timeSlots" 
                    :key="slot" 
                    :value="slot"
                  >
                    {{ slot }}
                  </option>
                </select>
              </div>
            </div>

            <!-- 表單按鈕 (保持原樣) -->
            <div class="form-actions">
              <button 
                type="button" 
                class="btn btn-secondary" 
                @click="closeModal"
                :disabled="loading"
              >
                取消
              </button>
              <button 
                type="submit" 
                class="btn btn-primary"
                :disabled="loading || subjectsLoading || teachersLoading"
              >
                <span v-if="loading">
                  <div class="btn-spinner"></div>
                  新增中...
                </span>
                <span v-else>新增課程</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </transition>
    </div>
</template>

<script setup>
import { onMounted, watch, ref } from 'vue'
import { useSchedule } from '@/composables/course/useSchedule'
import StatCard from '@/components/UI/StatCard.vue'



// 使用 composable
const {
  // 狀態
  loading,
  error,
  showForm,
  statistics,
  scheduleData,
  rooms,
  subjects,
  teachers,
  courses,
  newCourse,
  filteredSubjects,
  filteredTeachers,
  subjectsLoading,
  teachersLoading,
  
  // 常數
  daysOfWeek,
  timeSlots,
  
  // 方法
  addCourse,
  toggleForm,
  cancelForm,
  handleCellClick,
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
} = useSchedule()



// 組件掛載時初始化數據
onMounted(async () => {
  console.log('🚀 CourseSchedule 組件掛載')
  await initializeData()
  
  // 調試：查看載入的資料
  console.log('📊 載入的資料:', {
    scheduleData: scheduleData.value,
    courses: courses.value,
    subjects: subjects.value,
    teachers: teachers.value,
    rooms: rooms.value
  })
})

//課表選擇器
// 本地響應式變數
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

// 處理新增課程
const handleAddCourse = async () => {
  const result = await addCourse()
  if (result.success) {
    console.log('課程新增成功')
  } else {
    console.error('課程新增失敗:', result.message)
  }
}

// 處理重新整理
const handleRefresh = async () => {
  try {
    await refreshAllData()
    console.log('數據更新成功')
  } catch (err) {
    console.error('數據更新失敗:', err)
  }
}

// 處理匯出
const handleExport = async () => {
  try {
    await exportSchedule('csv')
  } catch (err) {
    console.error('匯出失敗:', err)
  }
}

// 關閉彈窗
const closeModal = () => {
  cancelForm()
}

// 暴露方法給模板（如果需要）
defineExpose({
  refreshAllData,
  addCourse,
  exportSchedule
})

</script>

<style scoped>


.course-scheduling {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background-color: #f8f9fa;
  color: #333;
  line-height: 1.6;
  min-height: 100vh;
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



/* 控制按钮区域 */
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

.btn-primary {
  background: #4285f4;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #3367d6;
}

.btn-success {
  background: #34a853;
  color: white;
}

.btn-success:hover:not(:disabled) {
  background: #2e8b47;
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

/* ====== 彈窗樣式 ====== */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}

.modal-content {
  background: white;
  border-radius: 16px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  max-width: 800px;
  width: 90%;
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px;
  border-bottom: 1px solid #e5e7eb;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
}

.modal-title {
  font-size: 20px;
  font-weight: 600;
  color: #1a1a1a;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.modal-close {
  background: none;
  border: none;
  cursor: pointer;
  padding: 8px;
  border-radius: 8px;
  color: #6b7280;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-close:hover {
  background: #f3f4f6;
  color: #374151;
}

.modal-body {
  padding: 24px;
  overflow-y: auto;
  flex: 1;
}

.modal-form {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 20px;
}

.form-group {
  display: flex;
  flex-direction: column;
}

.form-label {
  font-weight: 500;
  color: #374151;
  margin-bottom: 8px;
  font-size: 14px;
}

.form-input,
.form-select {
  padding: 12px 16px;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  font-size: 14px;
  transition: all 0.2s ease;
  background: white;
}

.form-input:focus,
.form-select:focus {
  outline: none;
  border-color: #4285f4;
  box-shadow: 0 0 0 3px rgba(66, 133, 244, 0.1);
}

.form-input:disabled,
.form-select:disabled {
  background-color: #f9fafb;
  cursor: not-allowed;
  opacity: 0.6;
}

.form-input::placeholder {
  color: #9ca3af;
  font-style: italic;
}

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  padding-top: 20px;
  border-top: 1px solid #e5e7eb;
}

.btn-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid transparent;
  border-top: 2px solid currentColor;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-right: 8px;
  display: inline-block;
}

/* 彈窗動畫 */
.modal-enter-active,
.modal-leave-active {
  transition: all 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .modal-content,
.modal-leave-to .modal-content {
  transform: scale(0.95) translateY(-20px);
}

/* 错误信息 */
.error-message {
  color: #ea4335;
  font-size: 14px;
  padding: 8px 12px;
  background: #fce8e6;
  border-radius: 6px;
  margin-left: auto;
}

/* 课程表样式 */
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

.course-cell {
  min-height: 80px;
  position: relative;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.course-cell:hover:not(.loading-cell) {
  background-color: #f8f9fa;
}

.course-cell.loading-cell {
  cursor: not-allowed;
  opacity: 0.6;
}

.course-info {
  background: #e3f2fd;
  border-radius: 8px;
  padding: 12px;
  margin: 4px;
  border-left: 4px solid #1976d2;
  font-size: 13px;
  line-height: 1.4;
  text-align: left;
  transition: all 0.2s ease;
}

.course-info:hover {
  background: #bbdefb;
  transform: scale(1.02);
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

.empty-cell {
  background: transparent;
  opacity: 0.5;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #9aa0a6;
  font-size: 24px;
  min-height: 80px;
  transition: all 0.2s ease;
}

.empty-cell:hover:not(.disabled) {
  background-color: #f0f7ff;
  opacity: 1;
}

.empty-cell.disabled {
  cursor: not-allowed;
  color: #dadce0;
}

/* 加载状态 */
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

/* 响应式设计 */
@media (max-width: 768px) {
  .container {
    padding: 15px;
  }
/* 
  .stats-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  } */

  .modal-content {
    width: 95%;
    margin: 10px;
  }

  .modal-header,
  .modal-body {
    padding: 16px;
  }

  .form-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .form-actions {
    flex-direction: column-reverse;
  }

  .form-actions .btn {
    width: 100%;
    justify-content: center;
  }

  .schedule-table {
    font-size: 12px;
  }

  .schedule-table th,
  .schedule-table td {
    padding: 8px 6px;
  }

  .course-info {
    padding: 8px;
    margin: 2px;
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
}

/* 平滑过渡 */
* {
  transition: color 0.2s ease, background-color 0.2s ease, border-color 0.2s ease;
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
  space-y: 16px;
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

.equipment-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 20px 0;
}

.equipment-chip {
  background: #e8f0fe;
  color: #1967d2;
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 500;
  border: 1px solid #dadce0;
  transition: all 0.2s ease;
}

.equipment-chip:hover {
  background: #d2e3fc;
  transform: scale(1.05);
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

/* 響應式設計 */
@media (max-width: 1200px) {
  .room-cards-container {
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 20px;
    padding: 24px;
  }
}

@media (max-width: 768px) {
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
  
  .section-actions {
    display: flex;
    justify-content: center;
  }
  
  .room-header {
    gap: 12px;
  }
  
  .room-icon {
    font-size: 32px;
    padding: 10px;
  }
  
  .room-name {
    font-size: 18px;
  }
  
  .equipment-tags {
    gap: 6px;
  }
  
  .equipment-chip {
    font-size: 11px;
    padding: 4px 8px;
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

/* 響應式設計 */
@media (max-width: 768px) {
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
}

/* 用戶資訊顯示 */
.filter-info {
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e8eaed;
}

.current-user {
  font-size: 16px;
  font-weight: 600;
  color: #1a1a1a;
}

.user-role {
  font-size: 14px;
  font-weight: 400;
  color: #5f6368;
  margin-left: 8px;
}

.filter-info-text {
  font-size: 13px;
  color: #5f6368;
  font-weight: 500;
}

/* 篩選標籤 */
.filter-tag {
  background: #e8f0fe;
  color: #1967d2;
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
  margin-left: 8px;
}

</style>