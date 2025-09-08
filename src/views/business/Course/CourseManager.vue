<template>
  <div class="course-management-page">
    <!-- Loading 狀態 -->
    <div v-if="loading" class="loading-overlay">
      <div class="loading-content">
        <Skeleton width="40px" height="40px" />
        <p>載入中...</p>
      </div>
    </div>

    

    <!-- 統計卡片區域 -->
    <div class="stats-grid">
      <StatCard 
        :value="Array.isArray(courses) ? courses.length : 0" 
        label="總課程數" 
        color="blue" 
        class="stat-card"
      />
      <StatCard 
        :value="activeCourses.length" 
        label="啟用課程" 
        color="green" 
        class="stat-card"
      />
      <StatCard 
        :value="totalRegistrations" 
        label="註冊總人次" 
        color="purple" 
        class="stat-card"
      />
    </div>

    <!-- 搜尋和篩選區域 -->
    <div class="filter-section">
      <div class="filter-left">
        <BaseSelect
  v-model="filterStatus"
  :options="[{ value: '', label: '全部狀態' }, ...statusOptions]"
  class="filter-select"
  placeholder="選擇狀態"
/>
        <BaseSelect
          v-model="filterType"
          :options="[
            { value: '', label: '全部類型' },
            ...courseTypes
          ]"
          class="filter-select"
          placeholder="選擇課程類型"
        />
        <BaseInput
          v-model="searchKeyword"
          placeholder="搜尋課程名稱、描述或編號"
          class="search-input"
          @keyup.enter="performSearch"
        />
      </div>
      <div class="filter-right">
        <!-- ✅ 移除搜尋按鈕，因為是即時搜尋 -->
        <BaseButton variant="secondary" @click="clearFilters">
          重置
        </BaseButton>
        <!-- ✅ 新增：搜尋結果統計 -->
        <div class="search-stats">
          {{ searchResultStats.message }}
        </div>
      </div>
    </div>

    <!-- 課程列表卡片 -->
    <div class="table-section">
      <div class="table-header">
        <div class="table-left">
          <h2>課程列表</h2>
          <!-- ✅ 新增：顯示篩選狀態 -->
          <div class="filter-tags" v-if="searchResultStats.isFiltered">
            <span v-if="filterStatus" class="filter-tag">
              狀態：{{ statusOptions.find(s => s.value === filterStatus)?.label }}
              <button @click="filterStatus = ''" class="filter-tag-remove">×</button>
            </span>
            <span v-if="filterType" class="filter-tag">
              類型：{{ courseTypes.find(t => t.value === filterType)?.label }}
              <button @click="filterType = ''" class="filter-tag-remove">×</button>
            </span>
            <span v-if="searchKeyword" class="filter-tag">
              關鍵字：{{ searchKeyword }}
              <button @click="searchKeyword = ''" class="filter-tag-remove">×</button>
            </span>
          </div>
        </div>
        <BaseButton @click="openModal()" variant="primary" class="add-button">
          新增課程
        </BaseButton>
      </div>

      <!-- ✅ 使用 filteredCourses 替代 courses -->
      <DataTable 
        :columns="tableColumns"
        :rows="filteredCourses"
        :loading="loading"
        emptyMessage="沒有符合條件的課程"
        class="course-table"
      >
        <template #id="{ row }">
          <span class="course-id">{{ row.id }}</span>
        </template>
        
        <template #name="{ row }">
          <div class="course-info">
            <div class="course-name">{{ row.name }}</div>
            <div v-if="row.description" class="course-description">{{ row.description }}</div>
          </div>
        </template>
        
        <template #type="{ row }">
          <span class="course-type-badge" :data-type="row.type">{{ row.type }}</span>
        </template>
        
        <template #schedule="{ row }">
          <div class="schedule-info">
            <div class="schedule-date">{{ formatDate(row.startDate) }}</div>
            <div class="schedule-to">至 {{ formatDate(row.endDate) }}</div>
          </div>
        </template>
        
        <template #capacity="{ row }">
          <span class="capacity-info">{{ row.minCapacity }} - {{ row.maxCapacity }} 人</span>
        </template>
        
        <template #registration="{ row }">
          <div class="registration-info">
            <span v-if="loadingRegistrations">
              <Skeleton width="40px" height="16px" />
            </span>
            <span v-else class="registration-count">
              {{ getRegistrationCount(row.id) }} 人
              <div v-if="registrationCounts[row.id] !== undefined" class="registration-percentage">
                {{ Math.round((registrationCounts[row.id] / row.maxCapacity) * 100) }}%
              </div>
            </span>
          </div>
        </template>
        
        <template #fee="{ row }">
          <span class="fee-amount">{{ formatCurrency(row.fee) }}</span>
        </template>
        
        <template #status="{ row }">
          <span :class="['status-badge', getStatusClass(row.status)]">
            {{ getStatusLabel(row.status) }}
          </span>
        </template>
        
        <template #actions="{ row }">
          <div class="action-buttons">
            <BaseButton @click="openModal(row)" variant="secondary" size="sm" class="action-btn edit-btn">
              編輯
            </BaseButton>
            <BaseButton @click="deleteCourseHandler(row.id)" variant="danger" size="sm" class="action-btn delete-btn">
              刪除
            </BaseButton>
          </div>
        </template>
      </DataTable>
    </div>

    <!-- 課程表單彈窗 -->
    <BaseModal :open="showModal" @close="closeModal" :disable-scroll="true">
      <div class="modal-content">
        <div class="modal-header">
          <h3>{{ editingCourse ? '編輯課程' : '新增課程' }}</h3>
            <BaseButton 
        v-if="!editingCourse" 
        type="button" 
        size="sm" 
        variant="secondary" 
        @click="fillDemoCourse"
        style="margin-left: 16px;"
      >
        一鍵填入範例
      </BaseButton>
        </div>
        
        <div class="modal-body">
          <!-- 課程編號 -->
          <div class="form-group">
            <label class="form-label">
              課程編號 *
              <span class="form-hint">
                {{ editingCourse ? '(不可修改)' : '(請輸入唯一編號)' }}
              </span>
            </label>
            <BaseInput
              v-model="formData.id"
              type="number"
              placeholder="請輸入課程編號（例：101）"
              :disabled="editingCourse !== null"
              :state="formErrors.id ? 'error' : 'normal'"
              :message="formErrors.id"
            />
          </div>

          <form @submit.prevent="submitForm">
            <div class="form-grid">
              <!-- 基本資訊 -->
              <div class="section-header">
                <h4>基本資訊</h4>
              </div>

              <div class="form-group">
                <label class="form-label">課程名稱 *</label>
                <BaseInput
                  v-model="formData.name"
                  placeholder="例：國一先修班"
                  :state="formErrors.name ? 'error' : 'normal'"
                  :message="formErrors.name"
                />
              </div>

              <div class="form-group">
                <label class="form-label">課程類型 *</label>
                <BaseSelect
                  v-model="formData.type"
                  :options="courseTypes"
                  placeholder="請選擇課程類型"
                />
              </div>

              <div class="form-group full-width">
                <label class="form-label">課程描述</label>
                <BaseInput
                  v-model="formData.description"
                  placeholder="請輸入課程描述"
                />
              </div>

              <!-- 新增：課程圖片區塊 -->
<div class="section-header">
  <h4>課程圖片</h4>
</div>

<div class="form-group full-width">
  <label class="form-label">課程圖片</label>
  
  <!-- 圖片預覽區域 -->
  <div class="image-preview-container">
    <div v-if="currentCourseImage" class="current-image">
      <img 
        :src="currentCourseImage" 
        alt="課程圖片" 
        class="preview-image"
      />
      <div class="image-overlay">
        <BaseButton 
          @click="deleteCourseImage" 
          variant="danger" 
          size="sm"
          :loading="imageLoading"
        >
          刪除
        </BaseButton>
      </div>
    </div>
    
    <div v-else class="no-image-placeholder">
      <div class="placeholder-icon">📸</div>
      <p>尚未上傳課程圖片</p>
    </div>
  </div>

  <!-- 文件上傳 -->
  <div class="image-upload-section">
    <input 
      ref="fileInput"
      type="file" 
      accept="image/*"
      style="display: none"
      @change="handleImageUpload"
    />
    <BaseButton 
      @click="$refs.fileInput.click()" 
      variant="secondary"
      :loading="imageLoading"
      :disabled="!formData.id"
    >
      {{ currentCourseImage ? '更換圖片' : '上傳圖片' }}
    </BaseButton>
    <p class="upload-hint">
      {{ !formData.id ? '請先填入課程編號' : '支援 JPG、PNG、GIF 格式，檔案大小不超過 5MB' }}
    </p>
  </div>
</div>

              <!-- 科目管理區塊 -->
              <div class="section-header full-width">
                <div class="section-title-row">
                  <h4>課程科目</h4>
                  <BaseButton 
                    type="button" 
                    @click="showSubjectModal = true" 
                    variant="secondary" 
                    size="sm"
                    v-if="editingCourse"
                    class="manage-subjects-btn"
                  >
                    管理科目
                  </BaseButton>
                </div>
              </div>
              
              <!-- 已選科目列表 -->
              <div v-if="selectedSubjects.length > 0" class="selected-subjects full-width">
                <div class="subjects-header">
                  已選科目 ({{ selectedSubjects.length }})
                </div>
                <div class="subjects-tags">
                  <span 
                    v-for="subject in selectedSubjects" 
                    :key="subject.id"
                    class="subject-tag"
                  >
                    {{ subject.name }}
                    <button 
                      type="button"
                      @click="removeSelectedSubject(subject.id)"
                      class="subject-tag-remove"
                    >
                      ×
                    </button>
                  </span>
                </div>
              </div>

              <!-- 新課程的科目選擇 -->
              <div v-if="!editingCourse" class="subject-selection full-width">
                <label class="form-label">選擇科目</label>
                <div class="subjects-list">
                  <div 
                    v-for="subject in subjects" 
                    :key="subject.id"
                    @click="toggleSubjectSelection(subject)"
                    class="subject-item"
                    :class="{ 'selected': selectedSubjects.some(s => s.id === subject.id) }"
                  >
                    <input 
                      type="checkbox" 
                      :checked="selectedSubjects.some(s => s.id === subject.id)"
                      @change="toggleSubjectSelection(subject)"
                    />
                    <span>{{ subject.name }}</span>
                  </div>
                </div>
                
                <div class="add-subject-section">
                  <BaseButton 
                    type="button" 
                    @click="showNewSubjectForm = !showNewSubjectForm" 
                    variant="secondary" 
                    size="sm"
                    class="toggle-form-btn"
                  >
                    {{ showNewSubjectForm ? '取消新增' : '+ 新增科目' }}
                  </BaseButton>
                </div>

                <!-- 新增科目表單 -->
                <div v-if="showNewSubjectForm" class="new-subject-form">
                  <div class="inline-form">
                    <div class="inline-form-input">
                      <label class="form-label-sm">科目名稱</label>
                      <BaseInput
                        v-model="newSubjectName"
                        placeholder="輸入科目名稱"
                        size="sm"
                      />
                    </div>
                    <BaseButton 
                      type="button" 
                      @click="addNewSubject" 
                      variant="primary" 
                      size="sm"
                      :loading="subjectLoading"
                    >
                      新增
                    </BaseButton>
                  </div>
                </div>
              </div>

              <!-- 容量和費用 -->
              <div class="section-header">
                <h4>容量和費用</h4>
              </div>

              <div class="form-group">
                <label class="form-label">最小容量 *</label>
                <BaseInput
                  v-model="formData.minCapacity"
                  type="number"
                  placeholder="最小學員人數"
                />
              </div>

              <div class="form-group">
                <label class="form-label">最大容量 *</label>
                <BaseInput
                  v-model="formData.maxCapacity"
                  type="number"
                  placeholder="最大學員人數"
                />
              </div>

              <div class="form-group">
                <label class="form-label">課程費用 *</label>
                <BaseInput
                  v-model="formData.fee"
                  type="number"
                  placeholder="課程費用 (TWD)"
                />
              </div>

              <!-- 日期設定 -->
              <div class="section-header">
                <h4>日期設定</h4>
              </div>

              <div class="form-group">
                <label class="form-label">課程開始日期 *</label>
                <BaseInput
                  v-model="formData.startDate"
                  type="date"
                />
              </div>

              <div class="form-group">
                <label class="form-label">課程結束日期 *</label>
                <BaseInput
                  v-model="formData.endDate"
                  type="date"
                />
              </div>

              <div class="form-group">
                <label class="form-label">報名開始日期 *</label>
                <BaseInput
                  v-model="formData.registrationStartDate"
                  type="date"
                />
              </div>

              <div class="form-group">
                <label class="form-label">報名結束日期 *</label>
                <BaseInput
                  v-model="formData.registrationEndDate"
                  type="date"
                />
              </div>

              <!-- 狀態和備註 -->
              <div class="section-header">
                <h4>狀態和備註</h4>
              </div>

              <div class="form-group">
                <label class="form-label">狀態 *</label>
                <BaseSelect
                  v-model="formData.status"
                  :options="statusOptions"
                />
              </div>

              <div class="form-group">
                <label class="form-label">狀態備註</label>
                <BaseInput
                  v-model="formData.statusNote"
                  placeholder="狀態相關備註"
                />
              </div>

              <div class="form-group full-width">
                <label class="form-label">備註</label>
                <BaseInput
                  v-model="formData.remark"
                  placeholder="其他備註事項"
                />
              </div>
            </div>

            <!-- 表單按鈕 -->
            <div class="modal-footer">
              <BaseButton type="button" @click="closeModal" variant="secondary">
                取消
              </BaseButton>
              <BaseButton type="submit" variant="primary" :loading="submitting">
                {{ editingCourse ? '更新' : '新增' }}
              </BaseButton>
            </div>
          </form>
        </div>
      </div>
    </BaseModal>

    <!-- 科目管理彈窗 -->
    <BaseModal :open="showSubjectModal" @close="showSubjectModal = false">
      <div class="subject-modal-content">
        <div class="modal-header">
          <h3>管理課程科目</h3>
        </div>

        <div class="modal-body">
          <!-- 當前科目 -->
          <div class="current-subjects">
            <h4>當前科目</h4>
            <div v-if="courseSubjects.length === 0" class="empty-state">
              此課程尚未新增任何科目
            </div>
            <div v-else class="subjects-tags">
              <div 
                v-for="subject in courseSubjects" 
                :key="subject.id"
                class="subject-tag removable"
              >
                <span>{{ subject.name }}</span>
                <button 
                  @click="removeSubjectFromCourse(subject.id)"
                  class="subject-tag-remove"
                >
                  ×
                </button>
              </div>
            </div>
          </div>

          <!-- 可用科目 -->
          <div class="available-subjects">
            <div class="available-subjects-header">
              <h4>可新增科目</h4>
              <BaseButton 
                @click="showNewSubjectInModal = !showNewSubjectInModal" 
                variant="secondary" 
                size="sm"
              >
                + 新增科目
              </BaseButton>
            </div>

            <!-- 新增科目表單 -->
            <div v-if="showNewSubjectInModal" class="new-subject-form">
              <div class="inline-form">
                <div class="inline-form-input">
                  <label class="form-label-sm">科目名稱</label>
                  <BaseInput
                    v-model="newSubjectName"
                    placeholder="輸入科目名稱"
                    size="sm"
                  />
                </div>
                <BaseButton 
                  @click="addNewSubject" 
                  variant="primary" 
                  size="sm"
                  :loading="subjectLoading"
                >
                  新增
                </BaseButton>
              </div>
            </div>

            <div v-if="availableSubjects.length === 0" class="empty-state">
              沒有可新增的科目
            </div>
            <div v-else class="available-subjects-list">
              <div 
                v-for="subject in availableSubjects" 
                :key="subject.id"
                class="available-subject-item"
              >
                <span>{{ subject.name }}</span>
                <BaseButton 
                  @click="addSubjectToCourse(subject.id)"
                  variant="primary" 
                  size="sm"
                >
                  新增
                </BaseButton>
              </div>
            </div>
          </div>

          <!-- 彈窗按鈕 -->
          <div class="modal-footer">
            <BaseButton @click="showSubjectModal = false" variant="secondary">
              關閉
            </BaseButton>
          </div>
        </div>
      </div>
    </BaseModal>

    <!-- 訊息提示 -->
    <ToastHost :messages="toastMessages" @close="removeToast" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue'
import StatCard from '@/components/UI/StatCard.vue'
import DataTable from '@/components/base/DataTable.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import Skeleton from '@/components/base/Skeleton.vue'

// 引入你的 useCourse 模組及其工具函數
import { 
  useCourse, 
  formatCurrency, 
  formatDate,
  courseTypes,    
  statusOptions,  
  getStatusLabel, 
  getStatusClass  
} from '@/composables/course/useCourse.js'

// 引入科目管理 composable
import { useSubject } from '@/composables/course/useSubject.js'

// 使用你的 useCourse composable
const {
  courses,
  loading,
  error,
  activeCourses,
  draftCourses,
  averageFee,
  fetchCourses,
  addCourse,
  editCourse,
  removeCourse,
  
  // 註冊人數相關
  registrationCounts,
  loadingRegistrations,
  getRegistrationCount,
  refreshAllData,


   courseImages,
  imageLoading,
  checkCourseImage,
  uploadImage,
  removeImage,
  getCourseImage
} = useCourse()

// 使用科目管理 composable
const {
  subjects,
  courseSubjects,
  availableSubjects,
  loading: subjectLoading,
  error: subjectError,
  fetchSubjects,
  addSubject,
  fetchCourseSubjectList,
  fetchAvailableSubjectList,
  addSubjectToCurrentCourse,
  addSubjectsToCurrentCourse,
  removeSubjectFromCurrentCourse,
  refreshCourseSubjects
} = useSubject()

// 組件狀態
const showModal = ref(false)
const showSubjectModal = ref(false)
const showNewSubjectForm = ref(false)
const showNewSubjectInModal = ref(false)
const editingCourse = ref(null)
const submitting = ref(false)
const toastMessages = ref([])
const toastId = ref(0)
const selectedSubjects = ref([])
const newSubjectName = ref('')

// 修改篩選條件為響應式
const filterStatus = ref('')
const filterType = ref('')
const searchKeyword = ref('')

// ✅ 新增：前端篩選的課程列表
const filteredCourses = computed(() => {
  if (!Array.isArray(courses.value)) return []
  
  let filtered = [...courses.value]
  
  // 狀態篩選
  if (filterStatus.value) {
    filtered = filtered.filter(course => course.status === filterStatus.value)
  }
  
  // 課程類型篩選
  if (filterType.value) {
    filtered = filtered.filter(course => course.type === filterType.value)
  }
  
  // 關鍵字搜尋（課程名稱、描述、編號）
  if (searchKeyword.value.trim()) {
    const keyword = searchKeyword.value.trim().toLowerCase()
    filtered = filtered.filter(course => {
      return (
        course.name?.toLowerCase().includes(keyword) ||
        course.description?.toLowerCase().includes(keyword) ||
        course.id?.toString().includes(keyword) ||
        course.remark?.toLowerCase().includes(keyword)
      )
    })
  }
  
  return filtered
})

// ✅ 新增：顯示搜尋結果統計
const searchResultStats = computed(() => {
  const total = Array.isArray(courses.value) ? courses.value.length : 0
  const filtered = filteredCourses.value.length
  const isFiltered = filterStatus.value || filterType.value || searchKeyword.value.trim()
  
  return {
    total,
    filtered,
    isFiltered,
    message: isFiltered ? `找到 ${filtered} 個課程（共 ${total} 個）` : `共 ${total} 個課程`
  }
})

// ✅ 修改：即時搜尋功能
const performSearch = () => {
  // 前端搜尋不需要 API 呼叫，由 computed 自動處理
  console.log('搜尋條件：', {
    status: filterStatus.value,
    type: filterType.value,
    keyword: searchKeyword.value
  })
}

// ✅ 修改：清除篩選
const clearFilters = () => {
  filterStatus.value = ''
  filterType.value = ''
  searchKeyword.value = ''
}

const formData = reactive({
  id: '',
  name: '',
  type: '',
  description: '',
  maxCapacity: '',
  minCapacity: '',
  fee: '',
  startDate: '',
  endDate: '',
  registrationStartDate: '',
  registrationEndDate: '',
  status: 'active',
  statusNote: '',
  remark: ''
})

const formErrors = reactive({
  name: '',
  id: ''
})

// 表格欄位定義
const tableColumns = [
  { key: 'id', label: '課程編號' },
  { key: 'name', label: '課程名稱' },
  { key: 'type', label: '課程類型' },
  { key: 'schedule', label: '上課時間' },
  { key: 'capacity', label: '人數限制' },
  { key: 'registration', label: '註冊數' },
  { key: 'fee', label: '費用' },
  { key: 'status', label: '狀態' },
  { key: 'actions', label: '操作' }
]

const totalRegistrations = computed(() => {
  if (!registrationCounts || Object.keys(registrationCounts).length === 0) {
    return 0;
  }
  
  return Object.values(registrationCounts).reduce((total, count) => {
    const numCount = typeof count === 'number' ? count : 0;
    return total + numCount;
  }, 0);
});

// 科目相關方法
const toggleSubjectSelection = (subject) => {
  const index = selectedSubjects.value.findIndex(s => s.id === subject.id)
  if (index > -1) {
    selectedSubjects.value.splice(index, 1)
  } else {
    selectedSubjects.value.push(subject)
  }
}

const removeSelectedSubject = (subjectId) => {
  const index = selectedSubjects.value.findIndex(s => s.id === subjectId)
  if (index > -1) {
    selectedSubjects.value.splice(index, 1)
  }
}

const addNewSubject = async () => {
  if (!newSubjectName.value.trim()) {
    showError('請輸入科目名稱')
    return
  }
  
  const result = await addSubject({ name: newSubjectName.value.trim() })
  
  if (result.success) {
    showSuccess(result.message)
    newSubjectName.value = ''
    showNewSubjectForm.value = false
    showNewSubjectInModal.value = false
    
    // 重新載入科目列表
    await fetchSubjects()
    
    // 如果在編輯模式，更新可用科目
    if (editingCourse.value) {
      await fetchAvailableSubjectList(editingCourse.value.id)
    }
  } else {
    showError(result.message)
  }
}

const addSubjectToCourse = async (subjectId) => {
  if (!editingCourse.value) return
  
  const result = await addSubjectToCurrentCourse(editingCourse.value.id, subjectId)
  
  if (result.success) {
    showSuccess(result.message)
  } else {
    showError(result.message)
  }
}

const removeSubjectFromCourse = async (subjectId) => {
  if (!editingCourse.value) return
  
  const result = await removeSubjectFromCurrentCourse(editingCourse.value.id, subjectId)
  
  if (result.success) {
    showSuccess(result.message)
  } else {
    showError(result.message)
  }
}

// 課程相關方法
const submitForm = async () => {
  submitting.value = true
  try {
    let result
    
    // 準備課程資料
    const courseData = { ...formData }
    console.log('課程資料:', courseData)

    if (editingCourse.value) {
      result = await editCourse(courseData)
    } else {
      // 新增課程時，包含選定的科目
      result = await addCourse(courseData)
      
      // 如果課程新增成功且有選擇科目，則新增科目關聯
      if (result.success && selectedSubjects.value.length > 0) {
        const subjectIds = selectedSubjects.value.map(s => s.id)
        const subjectResult = await addSubjectsToCurrentCourse(courseData.id, subjectIds)
        
        if (subjectResult.success) {
          showSuccess(`課程新增成功，已新增 ${subjectResult.addedCount || selectedSubjects.value.length} 個科目`)
        } else {
          showSuccess(result.message)
          showError('科目新增部分失敗：' + subjectResult.message)
        }
      }
    }
    
    if (result.success) {
      if (editingCourse.value) {
        showSuccess(result.message)
      } else if (selectedSubjects.value.length === 0) {
        showSuccess(result.message)
      }
      closeModal()
    } else {
      showError(result.message)
    }
  } finally {
    submitting.value = false
  }
}

const deleteCourseHandler = async (courseId) => {
  if (!confirm('確定要刪除此課程嗎？')) return
  
  const result = await removeCourse(courseId)
  if (result.success) {
    showSuccess('申請已提交')
  } else {
    showError(result.message)
  }
}

// Modal 處理
const openModal = async (course = null) => {
  editingCourse.value = course
  
  if (course) {
    // 編輯模式
    Object.assign(formData, course)
    // 載入課程科目
    await Promise.all([
      fetchCourseSubjectList(course.id),
      fetchAvailableSubjectList(course.id),
      checkCourseImage(course.id)
    ])
  } else {
    // 新增模式
    resetForm()
    selectedSubjects.value = []
    // 載入所有科目供選擇
    await fetchSubjects()
  }
  
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
  showSubjectModal.value = false
  editingCourse.value = null
  resetForm()
  selectedSubjects.value = []
  showNewSubjectForm.value = false
  showNewSubjectInModal.value = false
  newSubjectName.value = ''
}

const resetForm = () => {
  Object.assign(formData, {
    id: '',
    name: '',
    type: '',
    description: '',
    maxCapacity: '',
    minCapacity: '',
    fee: '',
    startDate: '',
    endDate: '',
    registrationStartDate: '',
    registrationEndDate: '',
    status: 'active',
    statusNote: '',
    remark: ''
  })
  Object.assign(formErrors, {
    name: '',
    id: ''
  })
}

// 訊息處理
const showSuccess = (message) => {
  const id = ++toastId.value
  toastMessages.value.push({
    id,
    text: message,
    type: 'success'
  })
  setTimeout(() => removeToast(id), 3000)
}

const showError = (message) => {
  const id = ++toastId.value
  toastMessages.value.push({
    id,
    text: message,
    type: 'error'
  })
  setTimeout(() => removeToast(id), 5000)
}

const removeToast = (id) => {
  const index = toastMessages.value.findIndex(msg => msg.id === id)
  if (index > -1) {
    toastMessages.value.splice(index, 1)
  }
}

// 輔助方法
const getPreparatoryCoursesCount = () => {
  return Array.isArray(courses.value) ? 
    courses.value.filter(course => course.type === '先修課程').length : 0
}

const fillDemoCourse = () => {
  Object.assign(formData, {
    id: '431', 
    name: '國三先修班demo',
    type: courseTypes[0]?.value || '先修課程',
    description: '這是一個範例課程, Demo 用。',
    maxCapacity: '40',
    minCapacity: '10',
    fee: '12000',
    startDate: '2025-09-01',
    endDate: '2026-01-31',
    registrationStartDate: '2025-08-01',
    registrationEndDate: '2025-08-31',
    status: 'active',
    statusNote: '',
    remark: '此為一鍵填入的範例資料'
  })
  selectedSubjects.value = subjects.value.slice(0, 2) // 自動選前兩個科目
}


const currentCourseImage = computed(() => {
  return formData.id ? getCourseImage(formData.id) : null
})

const handleImageUpload = async (event) => {
  const file = event.target.files[0]
  if (!file) return

  if (!formData.id) {
    showError('請先填入課程編號')
    return
  }

  const result = await uploadImage(formData.id, file)
  
  if (result.success) {
    showSuccess(result.message)
  } else {
    showError(result.message)
  }
  
  // 清空 input 值
  event.target.value = ''
}

const deleteCourseImage = async () => {
  if (!formData.id) return

  if (!confirm('確定要刪除課程圖片嗎？')) return

  const result = await removeImage(formData.id)
  
  if (result.success) {
    showSuccess(result.message)
  } else {
    showError(result.message)
  }
}


// 監聽錯誤狀態
watch(error, (newError) => {
  if (newError) {
    showError(newError)
  }
})

watch(subjectError, (newError) => {
  if (newError) {
    showError('科目操作錯誤：' + newError)
  }
})

// 組件掛載
onMounted(async () => {
  await refreshAllData()
  await fetchSubjects()
})
</script>

<style scoped>
/* 整體頁面樣式 */
.course-management-page {
  padding: 24px;
  background-color: #f8fafc;
  min-height: 100vh;
}

/* Loading 狀態 */
.loading-overlay {
  position: fixed;
  inset: 0;
  background: rgba(255, 255, 255, 0.95);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.loading-content {
  text-align: center;
}

.loading-content p {
  margin-top: 12px;
  color: #64748b;
  font-size: 14px;
}

/* 頁面標題 */
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32px;
  background: white;
  padding: 24px;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.page-title {
  font-size: 24px;
  font-weight: 700;
  color: #1e293b;
  margin: 0;
}

.page-actions {
  display: flex;
  gap: 12px;
}

.add-button {
  font-weight: 600;
  padding: 12px 24px;
}

/* 統計卡片區域 */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}

.stat-card {
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

/* 搜尋和篩選區域 */
.filter-section {
  background: white;
  padding: 24px;
  border-radius: 12px;
  margin-bottom: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
  flex-wrap: wrap;
}

.filter-left {
  display: flex;
  gap: 16px;
  flex: 1;
  min-width: 300px;
}

.filter-select,
.search-input {
  min-width: 180px;
}

.filter-right {
  display: flex;
  gap: 12px;
}

.search-button {
  background: #4f46e5;
  border-color: #4f46e5;
}

.search-button:hover {
  background: #4338ca;
  border-color: #4338ca;
}

/* 表格區域 */
.table-section {
  background: white;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
}

.table-header h2 {
  font-size: 18px;
  font-weight: 600;
  color: #1e293b;
  margin: 0;
}

.table-info {
  font-size: 14px;
  color: #64748b;
}

.course-table {
  margin: 0;
}

/* 表格內容樣式 */
.course-id {
  font-weight: 600;
  color: #4f46e5;
  background: #f0f9ff;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  display: inline-block;
}

.course-info {
  min-width: 200px;
}

.course-name {
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 4px;
  font-size: 14px;
}

.course-description {
  font-size: 12px;
  color: #64748b;
  line-height: 1.4;
}

.course-type-badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}

.course-type-badge[data-type="先修課程"] {
  background: #fef3c7;
  color: #d97706;
}

.course-type-badge[data-type="正規課程"] {
  background: #dbeafe;
  color: #2563eb;
}

.course-type-badge[data-type="夏令營"] {
  background: #dcfce7;
  color: #16a34a;
}

.course-type-badge[data-type="冬令營"] {
  background: #e0e7ff;
  color: #4f46e5;
}

.schedule-info {
  font-size: 13px;
  min-width: 120px;
}

.schedule-date {
  font-weight: 500;
  color: #1e293b;
}

.schedule-to {
  color: #64748b;
  font-size: 12px;
  margin-top: 2px;
}

.capacity-info {
  font-size: 13px;
  color: #374151;
  font-weight: 500;
}

.registration-info {
  min-width: 80px;
}

.registration-count {
  font-size: 13px;
  font-weight: 600;
  color: #1e293b;
}

.registration-percentage {
  font-size: 11px;
  color: #64748b;
  margin-top: 2px;
}

.fee-amount {
  font-weight: 600;
  color: #059669;
  font-size: 13px;
}

.status-badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}

.status-badge.status-active {
  background: #dcfce7;
  color: #16a34a;
}

.status-badge.status-draft {
  background: #fef3c7;
  color: #d97706;
}

.status-badge.status-archived {
  background: #f3f4f6;
  color: #6b7280;
}

.action-buttons {
  display: flex;
  gap: 8px;
}

.action-btn {
  min-width: 60px;
  font-size: 12px;
  padding: 6px 12px;
}

.edit-btn:hover {
  background: #3b82f6;
  color: white;
  border-color: #3b82f6;
}

.delete-btn:hover {
  background: #ef4444;
  color: white;
  border-color: #ef4444;
}

/* Modal 樣式 */
.modal-content {
  min-width: 800px;
  max-width: 90vw;
  max-height: 85vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.modal-header {
  padding: 24px 24px 0;
  border-bottom: 1px solid #e2e8f0;
  margin-bottom: 24px;
}

.modal-header h3 {
  margin: 0 0 24px 0;
  font-size: 20px;
  font-weight: 600;
  color: #1e293b;
}

.modal-body {
  flex: 1;
  overflow-y: auto;
  padding: 0 24px 24px;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 32px;
  padding-top: 24px;
  border-top: 1px solid #e2e8f0;
}

/* 表單樣式 */
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24px 20px;
}

.form-group {
  display: flex;
  flex-direction: column;
}

.form-group.full-width {
  grid-column: 1 / -1;
}

.form-label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #374151;
  font-size: 14px;
}

.form-label-sm {
  font-size: 12px;
  font-weight: 500;
  color: #374151;
  margin-bottom: 4px;
  display: block;
}

.form-hint {
  color: #6b7280;
  font-weight: 400;
  font-size: 12px;
}

.section-header {
  grid-column: 1 / -1;
  margin: 20px 0 16px 0;
}

.section-header h4 {
  font-weight: 600;
  color: #1e293b;
  margin: 0;
  font-size: 16px;
  padding-bottom: 8px;
  border-bottom: 2px solid #e2e8f0;
}

.section-title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.manage-subjects-btn {
  font-size: 12px;
  padding: 6px 12px;
}

/* 科目相關樣式 */
.selected-subjects {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
}

.subjects-header {
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 12px;
  color: #374151;
}

.subjects-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.subject-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #4f46e5;
  color: white;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
}

.subject-tag.removable {
  background: #3b82f6;
}

.subject-tag-remove {
  background: none;
  border: none;
  color: inherit;
  cursor: pointer;
  padding: 0;
  margin-left: 4px;
  font-size: 16px;
  line-height: 1;
  opacity: 0.8;
  transition: opacity 0.2s;
}

.subject-tag-remove:hover {
  opacity: 1;
}

.subject-selection {
  margin-bottom: 20px;
}

.subjects-list {
  border: 1px solid #d1d5db;
  border-radius: 8px;
  max-height: 220px;
  overflow-y: auto;
  background: white;
}

.subject-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  cursor: pointer;
  border-bottom: 1px solid #f3f4f6;
  transition: background-color 0.2s;
}

.subject-item:last-child {
  border-bottom: none;
}

.subject-item:hover {
  background-color: #f8fafc;
}

.subject-item.selected {
  background-color: #eff6ff;
  border-left: 4px solid #3b82f6;
}

.subject-item input[type="checkbox"] {
  margin: 0;
}

.add-subject-section {
  margin-top: 16px;
}

.toggle-form-btn {
  font-size: 13px;
  padding: 8px 16px;
}

.new-subject-form {
  margin-top: 16px;
  padding: 16px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #fafafa;
}

.inline-form {
  display: flex;
  gap: 12px;
  align-items: flex-end;
}

.inline-form-input {
  flex: 1;
}

/* 科目管理 Modal */
.subject-modal-content {
  min-width: 600px;
  max-width: 80vw;
}

.current-subjects,
.available-subjects {
  margin-bottom: 32px;
}

.current-subjects h4,
.available-subjects h4 {
  margin: 0 0 16px 0;
  font-weight: 600;
  color: #1e293b;
  font-size: 16px;
}

.available-subjects-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.empty-state {
  text-align: center;
  padding: 24px;
  color: #6b7280;
  background: #f9fafb;
  border-radius: 8px;
  font-size: 14px;
}

.available-subjects-list {
  border: 1px solid #d1d5db;
  border-radius: 8px;
  max-height: 300px;
  overflow-y: auto;
  background: white;
}

.available-subject-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #f3f4f6;
  transition: background-color 0.2s;
}

.available-subject-item:last-child {
  border-bottom: none;
}

.available-subject-item:hover {
  background-color: #f8fafc;
}

/* 響應式設計 */
@media (max-width: 1200px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .form-grid {
    grid-template-columns: 1fr;
  }
  
  .modal-content {
    min-width: 600px;
  }
}

@media (max-width: 768px) {
  .course-management-page {
    padding: 16px;
  }
  
  .page-header {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }
  
  .stats-grid {
    grid-template-columns: 1fr;
  }
  
  .filter-section {
    flex-direction: column;
    align-items: stretch;
  }
  
  .filter-left {
    flex-direction: column;
    min-width: auto;
  }
  
  .filter-right {
    align-self: flex-end;
  }
  
  .modal-content {
    min-width: 90vw;
    max-height: 90vh;
  }
  
  .subject-modal-content {
    min-width: 90vw;
  }
  
  .action-buttons {
    flex-direction: column;
  }
}

/* 動畫效果 */
.stat-card,
.filter-section,
.table-section,
.page-header {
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

/* 表格行 hover 效果 */
.course-table :deep(tbody tr) {
  transition: background-color 0.2s ease;
}

.course-table :deep(tbody tr:hover) {
  background-color: #f8fafc;
}

/* 改善按鈕的視覺效果 */
.add-button,
.search-button {
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  transition: all 0.2s ease;
}

.add-button:hover,
.search-button:hover {
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
  transform: translateY(-1px);
}
.search-stats {
  font-size: 14px;
  color: #64748b;
  padding: 8px 12px;
  background: #f1f5f9;
  border-radius: 6px;
  border-left: 3px solid #3b82f6;
}

/* ✅ 新增：篩選標籤區域 */
.filter-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}

.filter-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #e0f2fe;
  color: #0369a1;
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
  border: 1px solid #0ea5e9;
}

.filter-tag-remove {
  background: none;
  border: none;
  color: inherit;
  cursor: pointer;
  padding: 0;
  margin-left: 4px;
  font-size: 14px;
  line-height: 1;
  opacity: 0.7;
  transition: opacity 0.2s;
  border-radius: 50%;
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.filter-tag-remove:hover {
  opacity: 1;
  background: rgba(255, 255, 255, 0.3);
}

/* ✅ 新增：即時搜尋輸入框樣式 */
.search-input {
  min-width: 250px;
  transition: all 0.3s ease;
}

.search-input:focus {
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
  border-color: #3b82f6;
}

/* ✅ 新增：空狀態提示 */
.empty-search-state {
  text-align: center;
  padding: 48px 24px;
  color: #6b7280;
  background: #f9fafb;
  border-radius: 12px;
  margin: 24px 0;
}

.empty-search-state h3 {
  margin: 0 0 8px 0;
  font-size: 18px;
  color: #374151;
}

.empty-search-state p {
  margin: 0;
  font-size: 14px;
}

.empty-search-icon {
  width: 64px;
  height: 64px;
  margin: 0 auto 16px;
  opacity: 0.5;
}

/* ✅ 新增：篩選器激活狀態 */
.filter-select.has-value,
.search-input.has-value {
  border-color: #3b82f6;
  background-color: #eff6ff;
}

/* ✅ 新增：表格左側信息區域 */
.table-left {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.table-info {
  font-size: 14px;
  color: #64748b;
}

/* ✅ 新增：搜尋載入狀態 */
.search-loading {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #6b7280;
  font-size: 14px;
}

.search-loading-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid #e5e7eb;
  border-top: 2px solid #3b82f6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* ✅ 新增：篩選區域響應式改進 */
.filter-section {
  background: white;
  padding: 24px;
  border-radius: 12px;
  margin-bottom: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
  flex-wrap: wrap;
}

.filter-left {
  display: flex;
  gap: 16px;
  flex: 1;
  min-width: 300px;
  align-items: flex-end;
}

.filter-right {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}

/* ✅ 新增：搜尋高亮效果 */
.search-highlight {
  background-color: #fef08a;
  color: #a16207;
  padding: 1px 2px;
  border-radius: 2px;
  font-weight: 500;
}

/* ✅ 新增：快速篩選按鈕組 */
.quick-filters {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

.quick-filter-btn {
  padding: 6px 12px;
  font-size: 12px;
  border: 1px solid #d1d5db;
  background: white;
  color: #6b7280;
  border-radius: 16px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.quick-filter-btn:hover {
  border-color: #3b82f6;
  color: #3b82f6;
}

.quick-filter-btn.active {
  background: #3b82f6;
  color: white;
  border-color: #3b82f6;
}

/* ✅ 新增：搜尋結果計數動畫 */
.search-stats {
  font-size: 14px;
  color: #64748b;
  padding: 8px 12px;
  background: #f1f5f9;
  border-radius: 6px;
  border-left: 3px solid #3b82f6;
  transition: all 0.3s ease;
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(-4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* ✅ 響應式設計改進 */
@media (max-width: 768px) {
  .filter-section {
    flex-direction: column;
    align-items: stretch;
  }
  
  .filter-left {
    flex-direction: column;
    min-width: auto;
    gap: 12px;
  }
  
  .filter-right {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  
  .search-stats {
    text-align: center;
    order: -1;
  }
  
  .filter-tags {
    flex-direction: column;
    gap: 6px;
  }
  
  .filter-tag {
    align-self: flex-start;
  }
  
  .quick-filters {
    flex-wrap: wrap;
    gap: 6px;
  }
}

@media (max-width: 480px) {
  .filter-left {
    gap: 8px;
  }
  
  .search-input {
    min-width: auto;
  }
  
  .filter-select {
    min-width: auto;
  }
}

/* ✅ 新增：無結果狀態的動畫 */
.empty-search-state {
  animation: slideInUp 0.4s ease;
}

@keyframes slideInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* ✅ 新增：表格行數據高亮（搜尋結果） */
.course-table :deep(tbody tr.search-match) {
  background-color: #fef9e7;
  border-left: 3px solid #f59e0b;
}

/* ✅ 新增：篩選器清除所有按鈕 */
.clear-all-filters {
  font-size: 12px;
  color: #ef4444;
  text-decoration: underline;
  cursor: pointer;
  padding: 4px 8px;
  border: none;
  background: none;
  transition: color 0.2s ease;
}

.clear-all-filters:hover {
  color: #dc2626;
}

/* 圖片上傳相關樣式 */
.image-preview-container {
  margin-bottom: 16px;
}

.current-image {
  position: relative;
  display: inline-block;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.preview-image {
  width: 200px;
  height: 120px;
  object-fit: cover;
  display: block;
}

.image-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.2s;
}

.current-image:hover .image-overlay {
  opacity: 1;
}

.no-image-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 200px;
  height: 120px;
  border: 2px dashed #d1d5db;
  border-radius: 8px;
  background: #f9fafb;
  color: #6b7280;
}

.placeholder-icon {
  font-size: 2rem;
  margin-bottom: 8px;
}

.no-image-placeholder p {
  margin: 0;
  font-size: 14px;
}

.image-upload-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.upload-hint {
  font-size: 12px;
  color: #6b7280;
  margin: 0;
}

/* 響應式調整 */
@media (max-width: 768px) {
  .preview-image {
    width: 150px;
    height: 90px;
  }
  
  .no-image-placeholder {
    width: 150px;
    height: 90px;
  }
}

</style>

