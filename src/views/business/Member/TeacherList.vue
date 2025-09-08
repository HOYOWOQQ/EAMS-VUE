<template>
  <div>
    <!-- 頁面標題 -->
    <!-- <PageTitleBar title="教師管理">
      <template #actions>
      </template>
    </PageTitleBar> -->

    <!-- 統計面板區域 - 使用 StatCard 組件 -->
    <BaseSection style="margin-bottom: 24px;">
      <template #header>
        <h3 style="margin: 0; font-size: 16px; font-weight: 600; color: #374151;">📊 教師統計概覽</h3>
      </template>
      
      <!-- 統計面板載入狀態 -->
      <div v-if="loading" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px;">
        <div v-for="n in 4" :key="n" style="text-align: center; padding: 20px; background: white; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          <Skeleton height="32px" width="60px" style="margin: 0 auto 8px;" />
          <Skeleton height="14px" width="80px" style="margin: 0 auto;" />
        </div>
      </div>

      <!-- 使用 StatCard 組件 - 更新為4張卡片 -->
      <div v-else style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px;">
        <StatCard 
          :value="teacherStats.total" 
          label="教師總數" 
          color="blue" 
        />
        <StatCard 
          :value="teacherStats.todayActive" 
          label="今日授課教師" 
          color="green" 
        />
        <StatCard 
          :value="teacherStats.weeklyTotalCourses" 
          label="本週總課程數" 
          color="purple"
        />
        <!-- <StatCard 
          :value="teacherStats.specialtySubjectCount" 
          label="專長科目數量" 
          color="yellow"
        /> -->
      </div>
    </BaseSection>

    <!-- 搜尋篩選區域 -->
    <BaseSection style="margin-bottom: 24px;">
      <template #header>
        <h3 style="margin: 0; font-size: 16px; font-weight: 600; color: #374151;">🔍 搜尋篩選</h3>
      </template>
      <div style="display: flex; gap: 20px; align-items: end; flex-wrap: wrap;">
        <div style="min-width: 200px; max-width: 300px;">
          <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">姓名搜尋</label>
          <BaseInput
            v-model="searchFilters.name"
            placeholder="請輸入教師姓名"
            @keypress="handleEnterKey"
          />
        </div>

        <!-- <div style="min-width: 120px;">
          <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">專長</label>
          <BaseSelect
            v-model="searchFilters.specialty"
            :options="specialtyFilterOptions"
            placeholder="請選擇"
            @change="performSearch"
          />
        </div> -->

        <div style="display: flex; gap: 8px; padding-bottom: 2px;">
          <BaseButton @click="performSearch" variant="primary" size="md">
            🔍 查詢
          </BaseButton>
          <BaseButton @click="clearSearch" variant="secondary" size="md">
            ↻ 清除
          </BaseButton>
        </div>
      </div>
    </BaseSection>

    <!-- 教師列表區域 - 使用 DataTable 組件 -->
    <BaseSection style="margin-bottom: 24px;">
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center; width: 100%;">
          <h3 style="margin: 0; font-size: 16px; font-weight: 600; color: #374151;">👩‍🏫 教師列表</h3>
        </div>
      </template>

      <!-- DataTable 組件 -->
      <DataTable
        :columns="tableColumns"
        :rows="paginatedTeachers"
        :loading="loading"
        :empty-message="error || '沒有找到符合條件的教師'"
      >
        <!-- 帳號欄位 -->
        <template #account="{ row }">
          <strong>{{ row.account }}</strong>
        </template>

        <!-- 姓名欄位 -->
        <template #name="{ row }">
          {{ row.name }}
        </template>

        <!-- 性別欄位 -->
        <template #gender="{ row }">
          <span :style="{ 
            color: getTeacherDetail(row.id)?.gender === '男' ? '#3b82f6' : '#ec4899',
            fontWeight: '500'
          }">
            {{ getTeacherDetail(row.id)?.gender || '-' }}
          </span>
        </template>

        <!-- 今日課程欄位 -->
        <template #todayCourses="{ row }">
          <div v-if="loadingSchedule">
            <Skeleton height="16px" width="60px" />
          </div>
          <div v-else>
            <div v-if="getTeacherTodayCourses(row.id).length > 0" style="font-size: 14px;">
              <div style="color: #059669; font-weight: 500;">{{ getTeacherTodayCourses(row.id).length }} 堂課</div>
              <div style="font-size: 11px; color: #64748b;">
                {{ getTeacherTodayCourses(row.id)
                    .slice(0, 2)
                    .map(c => {
                      const name = formatCourseName(c)
                      // 切割後移除日期部分
                      const parts = name.split('-')
                      // parts[0] = 課程103
                      // parts[1] = 2025-08-26
                      // parts[2] = 第1-1節
                      return parts[0] + '-' + parts[4] + '-' + parts[5]
                    })
                    .join(', ') 
                }}


                <span v-if="getTeacherTodayCourses(row.id).length > 2">...</span>
              </div>
            </div>
            <div v-else style="color: #6b7280; font-size: 14px;">無課程</div>
          </div>
        </template>

        <!-- 本週時數欄位 -->
        <template #weeklyHours="{ row }">
          <div v-if="loadingSchedule">
            <Skeleton height="16px" width="40px" />
          </div>
          <div v-else>
            <span style="font-weight: 500; color: #059669;">
              {{ calculateTeacherWeeklyHours(row.id) }}h
            </span>
            <div style="font-size: 11px; color: #64748b;">
              {{ getTeacherWeeklyCourses(row.id).length }} 門課程
            </div>
          </div>
        </template>

        <!-- 年資欄位 -->
        <template #workYears="{ row }">
          <span style="font-weight: 500; color: #059669;">
            {{ calculateWorkYears(getTeacherDetail(row.id)?.hireDate) }}年
          </span>
        </template>

        <!-- 狀態欄位 -->
        <template #status="{ row }">
          <span :class="getStatusClass(getStatusValue(row.status))">
            {{ getStatusValue(row.status) ? '啟用' : '停用' }}
          </span>
        </template>

        <!-- 操作欄位 -->
        <template #actions="{ row }">
          <div style="display: flex; gap: 8px;">
            <BaseButton 
              @click="openTeacherDetailModal(row.id)" 
              variant="primary" 
              size="sm"
            >
              檢視詳情
            </BaseButton>
          </div>
        </template>
      </DataTable>

      <!-- Pagination 組件 -->
      <Pagination 
        v-if="filteredTeachers.length > 0"
        :page="currentPage" 
        :pageSize="pageSize" 
        :total="filteredTeachers.length"
        @update:page="handlePageChange"
      />
    </BaseSection>

    <!-- 教師詳情彈窗 -->
    <BaseModal :open="showDetailModal" @close="closeDetailModal" title="教師詳細資訊">
      <div v-if="selectedTeacher" style="min-width: 800px; max-width: 1400px;">
        <!-- 彈窗標題區域 -->
        <div style="display: flex; align-items: center; gap: 16px; margin-bottom: 24px; padding: 20px; background: linear-gradient(135deg, #475569 0%, #334155 100%); border-radius: 12px; color: white;">
  <!-- 教師頭像 -->
  <div style="position: relative;">
    <img 
      :src="getTeacherAvatar(selectedTeacher.id)" 
      :alt="selectedTeacher.name"
      @error="handleAvatarError(selectedTeacher.id)"
      style="width: 64px; height: 64px; border-radius: 50%; border: 3px solid rgba(255,255,255,0.3); object-fit: cover;"
    />
    <!-- 載入中遮罩 -->
    <div v-if="loadingAvatars[selectedTeacher.id]" 
         style="position: absolute; top: 0; left: 0; width: 64px; height: 64px; border-radius: 50%; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center;">
      <div style="width: 20px; height: 20px; border: 2px solid #fff; border-top: 2px solid transparent; border-radius: 50%; animation: spin 1s linear infinite;"></div>
    </div>
  </div>
  
  <div>
    <h3 style="margin: 0; font-size: 24px; font-weight: 600;">{{ selectedTeacher.name }}</h3>
    <p style="margin: 4px 0 0 0; font-size: 16px; opacity: 0.9;">{{ selectedTeacher.account }}</p>
  </div>
</div>

        <!-- 詳情內容 -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px;">
          
          <!-- 基本資訊卡片 -->
          <BaseSection padding="md">
            <template #header>
              <h5 style="margin: 0; font-size: 16px; font-weight: 600; color: #374151; display: flex; align-items: center; gap: 8px;">
                👤 基本資訊
              </h5>
            </template>
            
            <div v-if="loadingProfile">
              <Skeleton height="40px" width="100%" style="margin-bottom: 12px;" />
              <Skeleton height="40px" width="100%" style="margin-bottom: 12px;" />
              <Skeleton height="40px" width="100%" />
            </div>
            <div v-else style="space-y: 12px;">
              <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">
                <span style="color: #6b7280;">性別</span>
                <span style="font-weight: 500;">{{ getTeacherDetail(selectedTeacher.id)?.gender || '-' }}</span>
              </div>
              <!-- <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">
                <span style="color: #6b7280;">專長</span>
                <span style="font-weight: 500;">{{ getTeacherDetail(selectedTeacher.id)?.specialty || '-' }}</span>
              </div> -->
              <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">
                <span style="color: #6b7280;">到職日期</span>
                <span style="font-weight: 500;">{{ formatDate(getTeacherDetail(selectedTeacher.id)?.hireDate) }}</span>
              </div>
              <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">
                <span style="color: #6b7280;">工作年資</span>
                <span style="font-weight: 500; color: #059669;">{{ calculateWorkYears(getTeacherDetail(selectedTeacher.id)?.hireDate) }}年</span>
              </div>
              <div style="display: flex; justify-content: space-between; padding: 8px 0;">
                <span style="color: #6b7280;">電話</span>
                <span style="font-weight: 500;">{{ getTeacherDetail(selectedTeacher.id)?.phone || '-' }}</span>
              </div>
            </div>
          </BaseSection>

          <!-- 本週課程安排卡片 -->
          <BaseSection padding="md">
            <template #header>
              <h5 style="margin: 0; font-size: 16px; font-weight: 600; color: #374151; display: flex; align-items: center; gap: 8px;">
                📅 本週課程
              </h5>
            </template>
            
            <div v-if="loadingSchedule">
              <Skeleton height="20px" width="100%" style="margin-bottom: 8px;" />
              <Skeleton height="20px" width="100%" style="margin-bottom: 8px;" />
              <Skeleton height="20px" width="100%" style="margin-bottom: 8px;" />
              <Skeleton height="20px" width="100%" />
            </div>
            <div v-else style="space-y: 12px;">
              <!-- 如果有課程資料 -->
              <div v-if="getTeacherWeeklyCourses(selectedTeacher.id).length > 0">
                <!-- 顯示前幾門課程 -->
                <div 
                  v-for="(course, index) in getTeacherWeeklyCourses(selectedTeacher.id).slice(0, 4)" 
                  :key="`${course.id}-${course.dayOfWeek}`"
                  style="padding: 12px 0; border-bottom: 1px solid #f1f5f9;"
                >
                  <!-- 課程名稱 -->
                  <div style="font-weight: 500; color: #1f2937; font-size: 16px; margin-bottom: 4px;">
                    {{ formatCourseName(course) }}
                  </div>
                  <!-- 時間和教室 -->
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="color: #6b7280; font-size: 16px;">
                      {{ formatCourseTime(course) }}
                    </span>
                    <span style="color: #059669; font-weight: 500; font-size: 12px;">
                      {{ formatClassroom(course) }}
                    </span>
                  </div>
                </div>
                
                <!-- 如果課程超過4門，顯示更多資訊 -->
                <div v-if="getTeacherWeeklyCourses(selectedTeacher.id).length > 4" 
                    style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; text-align: center;">
                  <span style="color: #6b7280; font-size: 12px; font-style: italic;">
                    還有 {{ getTeacherWeeklyCourses(selectedTeacher.id).length - 4 }} 門課程未顯示
                  </span>
                </div>
                
                <!-- 統計資訊 -->
                <!-- <div style="padding: 12px 0; background: #f8fafc; border-radius: 6px; text-align: center; margin-top: 8px;">
                  <span style="color: #374151; font-weight: 600; font-size: 14px;">
                    本週總計：
                  </span>
                  <span style="color: #059669; font-weight: 600; margin-left: 8px;">
                    {{ getTeacherWeeklyCourses(selectedTeacher.id).length }} 門課程
                  </span>
                  <span style="color: #6b7280; margin: 0 4px;">•</span>
                  <span style="color: #059669; font-weight: 600;">
                    {{ calculateTeacherWeeklyHours(selectedTeacher.id) }} 小時
                  </span>
                </div> -->
              </div>
              
              <!-- 無課程時的顯示 -->
              <div v-else style="text-align: center; padding: 20px 0;">
                <div style="font-size: 24px; margin-bottom: 8px; opacity: 0.5;">📅</div>
                <div style="color: #6b7280; font-weight: 500; margin-bottom: 4px;">
                  本週無排課
                </div>
                <div style="color: #9ca3af; font-size: 12px;">
                  或課程資料尚未載入
                </div>
              </div>
            </div>
          </BaseSection>

          <!-- 教學統計 -->
          <BaseSection padding="md">
            <template #header>
              <h5 style="margin: 0; font-size: 16px; font-weight: 600; color: #374151; display: flex; align-items: center; gap: 8px;">
                📊 教學統計
              </h5>
            </template>
            
            <div v-if="loadingSchedule">
              <Skeleton height="20px" width="100%" style="margin-bottom: 8px;" />
              <Skeleton height="20px" width="100%" style="margin-bottom: 8px;" />
              <Skeleton height="20px" width="100%" style="margin-bottom: 8px;" />
              <Skeleton height="20px" width="100%" />
            </div>
            <div v-else style="space-y: 12px;">
              <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">
                <span style="color: #6b7280;">本週課程數量</span>
                <span style="font-weight: 500;">{{ getTeacherWeeklyCourses(selectedTeacher.id).length }} 堂</span>
              </div>
              <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">
                <span style="color: #6b7280;">本週總時數</span>
                <span style="font-weight: 500;">{{ calculateTeacherWeeklyHours(selectedTeacher.id) }} 小時</span>
              </div>
              <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">
                <span style="color: #6b7280;">今日課程數量</span>
                <span style="font-weight: 500;">{{ getTeacherTodayCourses(selectedTeacher.id).length }} 堂</span>
              </div>
              <div style="display: flex; justify-content: space-between; padding: 8px 0;">
                <span style="color: #6b7280;">平均每日時數</span>
                <span style="font-weight: 500;">{{ (calculateTeacherWeeklyHours(selectedTeacher.id) / 5).toFixed(1) }} 小時</span>
              </div>
            </div>
          </BaseSection>

          <!-- 備註資訊卡片 -->
          <BaseSection padding="md">
            <template #header>
              <h5 style="margin: 0; font-size: 16px; font-weight: 600; color: #374151; display: flex; align-items: center; gap: 8px;">
                📝 備註資訊
              </h5>
            </template>
            
            <div v-if="loadingProfile">
              <Skeleton height="80px" width="100%" />
            </div>
            <div v-else>
              <div v-if="getTeacherDetail(selectedTeacher.id)?.remark" style="background: #f8fafc; border-radius: 8px; padding: 16px;">
                <p style="margin: 0; line-height: 1.6; color: #374151;">{{ getTeacherDetail(selectedTeacher.id).remark }}</p>
              </div>
              <div v-else style="text-align: center; color: #6b7280; padding: 20px;">
                <div style="font-size: 24px; margin-bottom: 8px;">📄</div>
                <div>暫無備註資訊</div>
              </div>
            </div>
          </BaseSection>

        </div>
      </div>
      
      <template #footer>
        <BaseButton @click="closeDetailModal" variant="primary">
          關閉
        </BaseButton>
      </template>
    </BaseModal>

    <!-- Toast 訊息 -->
    <ToastHost :messages="toastMessages" @close="removeToast" />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import BaseSection from '@/components/base/BaseSection.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import DataTable from '@/components/base/DataTable.vue'
import PageTitleBar from '@/components/base/PageTitleBar.vue'
import Pagination from '@/components/base/Pagination.vue'
import Skeleton from '@/components/base/Skeleton.vue'
import StatCard from '@/components/UI/StatCard.vue'

import defaultAvatarImg from '@/assets/images/default-avatar.jpg'

// 引入API
import { 
  fetchMemberList, 
  fetchMemberProfile,
  getCurrentUserFromToken, 
  isTokenValid, 
  hasPermission
} from '@/api/member/member.js'
import { fetchScheduleData } from '@/api/course/schedule.js'

import { API_BASE_URL } from '@/config/api.js'
import { onUnmounted } from 'vue'

const router = useRouter()

// 狀態管理
const loading = ref(false)
const error = ref(null)
const teacherList = ref([])
const toastMessages = ref([])
const toastId = ref(0)
const hasEditPermission = ref(false)
const hasViewPermission = ref(false)

// 分頁相關狀態
const currentPage = ref(1)
const pageSize = ref(10)

// 彈窗相關狀態
const showDetailModal = ref(false)
const selectedTeacher = ref(null)

// 排課數據
const scheduleData = ref([])
const loadingSchedule = ref(false)

// 個人資料數據
const teacherProfiles = ref({})
const loadingProfile = ref(false)

// 添加頭像相關的狀態管理
const teacherAvatars = ref({}) // 存儲教師頭像 URL
const loadingAvatars = ref({}) // 頭像載入狀態
const avatarErrors = ref({}) // 頭像錯誤狀態

// 表格欄位定義
const tableColumns = ref([
  { key: 'account', label: '帳號' },
  { key: 'name', label: '姓名' },
  { key: 'gender', label: '性別' },
  { key: 'todayCourses', label: '今日課程' },
  { key: 'weeklyHours', label: '本週時數' },
  { key: 'workYears', label: '年資' },
  { key: 'status', label: '狀態' },
  { key: 'actions', label: '操作' }
])

// 搜尋條件
const searchFilters = reactive({
  name: '',
  specialty: '',
  gender: '',
  status: ''
})

// 篩選選項
const specialtyFilterOptions = computed(() => {
  const specialties = [...new Set(
    Object.values(teacherProfiles.value)
      .map(t => t?.teacher?.specialty)
      .filter(s => s)
  )]
  return [
    { value: '', label: '全部專長' },
    ...specialties.map(s => ({ value: s, label: s }))
  ]
})

const genderFilterOptions = [
  { value: '', label: '全部性別' },
  { value: '男', label: '男' },
  { value: '女', label: '女' }
]

const statusFilterOptions = [
  { value: '', label: '全部狀態' },
  { value: 'active', label: '啟用' },
  { value: 'inactive', label: '停用' }
]

function base64UrlDecode(input) {
  let str = input.replace(/-/g, '+').replace(/_/g, '/')
  const pad = str.length % 4
  if (pad) str += '='.repeat(4 - pad)
  return atob(str)
}

function parseJwt(token) {
  try {
    if (!token) return null
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const payloadJson = base64UrlDecode(parts[1])
    return JSON.parse(payloadJson)
  } catch (e) {
    console.error('Token 解析失敗:', e)
    return null
  }
}

function checkPermissions() {
  hasViewPermission.value = hasPermission('user.manage') || 
                            hasPermission('system.settings.manage')
  hasEditPermission.value = hasPermission('user.manage')
}

// 修改 getTeacherDetail 函數，新增備註欄位
function getTeacherDetail(teacherId) {
  const profile = teacherProfiles.value[teacherId]
  if (!profile) return {}
  
  return {
    phone: profile.member?.phone,
    gender: profile.teacher?.gender,
    specialty: profile.teacher?.specialty,
    hireDate: profile.teacher?.hireDate,
    address: profile.teacher?.address,
    remark: profile.teacher?.remark
  }
}

// 教師統計數據
const teacherStats = computed(() => {
  const total = teacherList.value.length
  
  const profileValues = Object.values(teacherProfiles.value)
  const male = profileValues.filter(p => p?.teacher?.gender === '男').length
  const female = profileValues.filter(p => p?.teacher?.gender === '女').length
  
  const currentDate = new Date()
  const validHireDates = profileValues
    .map(p => p?.teacher?.hireDate)
    .filter(date => date)
    .map(date => new Date(date))
  
  let averageYears = 0
  if (validHireDates.length > 0) {
    const totalYears = validHireDates.reduce((sum, hireDate) => {
      const years = (currentDate - hireDate) / (1000 * 60 * 60 * 24 * 365.25)
      return sum + Math.max(0, years)
    }, 0)
    averageYears = Math.round((totalYears / validHireDates.length) * 10) / 10
  }
  
  const todayActive = teacherList.value.filter(t => getTeacherTodayCourses(t.id).length > 0).length
  const weeklyTotalCourses = teacherList.value.reduce((sum, t) => sum + getTeacherWeeklyCourses(t.id).length, 0)
  
  const allSpecialties = profileValues
    .map(p => p?.teacher?.specialty)
    .filter(s => s && s.trim())
  
  const subjectSet = new Set()
  allSpecialties.forEach(specialty => {
    const subjects = specialty.split(/[,、\/\s]+/).filter(s => s.trim())
    subjects.forEach(subject => {
      if (subject.trim()) {
        subjectSet.add(subject.trim())
      }
    })
  })
  
  const specialtySubjectCount = subjectSet.size
  
  return {
    total,
    male,
    female,
    averageYears,
    todayActive,
    weeklyTotalCourses,
    specialtySubjectCount
  }
})

// 篩選後的教師列表
const filteredTeachers = computed(() => {
  let filtered = [...teacherList.value]

  if (searchFilters.name) {
    filtered = filtered.filter(t => 
      t.name && t.name.toLowerCase().includes(searchFilters.name.toLowerCase())
    )
  }

  if (searchFilters.specialty) {
    filtered = filtered.filter(t => {
      const profile = teacherProfiles.value[t.id]
      return profile?.teacher?.specialty === searchFilters.specialty
    })
  }

  if (searchFilters.gender) {
    filtered = filtered.filter(t => {
      const profile = teacherProfiles.value[t.id]
      return profile?.teacher?.gender === searchFilters.gender
    })
  }

  if (searchFilters.status) {
    if (searchFilters.status === 'active') {
      filtered = filtered.filter(t => getStatusValue(t.status))
    } else if (searchFilters.status === 'inactive') {
      filtered = filtered.filter(t => !getStatusValue(t.status))
    }
  }

  return filtered
})

// 分頁數據
const paginatedTeachers = computed(() => {
  const startIndex = (currentPage.value - 1) * pageSize.value
  const endIndex = startIndex + pageSize.value
  return filteredTeachers.value.slice(startIndex, endIndex)
})

function handlePageChange(page) {
  currentPage.value = page
}

function loadTeacherProfile(teacherId) {
  if (teacherProfiles.value[teacherId]) {
    return
  }
  
  loadingProfile.value = true
  
  fetchMemberProfile({ id: teacherId })
    .then(data => {
      console.log(`教師 ${teacherId} 個人資料:`, data)
      teacherProfiles.value[teacherId] = data
    })
    .catch(err => {
      console.error(`載入教師 ${teacherId} 個人資料失敗:`, err)
      teacherProfiles.value[teacherId] = {}
    })
    .finally(() => {
      loadingProfile.value = false
    })
}

function loadAllTeacherProfiles() {
  console.log('開始批量載入教師詳細資料...')
  const promises = teacherList.value.map(teacher => {
    if (!teacherProfiles.value[teacher.id]) {
      return fetchMemberProfile({ id: teacher.id })
        .then(data => {
          console.log(`載入教師 ${teacher.name} 的詳細資料:`, data)
          teacherProfiles.value[teacher.id] = data
        })
        .catch(err => {
          console.error(`載入教師 ${teacher.name} 的詳細資料失敗:`, err)
          teacherProfiles.value[teacher.id] = {}
        })
    }
    return Promise.resolve()
  })

  Promise.all(promises).then(() => {
    console.log('所有教師詳細資料載入完成')
    console.log('teacherProfiles:', teacherProfiles.value)
  })
}

// 新的排課數據載入函數
async function loadScheduleData() {
  loadingSchedule.value = true
  
  try {
    const today = new Date()
    const startOfWeek = new Date(today)
    const endOfWeek = new Date(today)
    
    startOfWeek.setDate(today.getDate() - today.getDay() + 1)
    endOfWeek.setDate(startOfWeek.getDate() + 6)
    
    const params = {
      startDate: startOfWeek.toISOString().split('T')[0],
      endDate: endOfWeek.toISOString().split('T')[0]
    }
    
    console.log('載入排課資料，參數:', params)
    
    const response = await fetchScheduleData(params)
    console.log('排課 API 完整回應:', response)
    
    // 處理不同的回應格式
    let processedData = []
    if (Array.isArray(response)) {
      processedData = response
    } else if (response && response.data && Array.isArray(response.data)) {
      processedData = response.data
    } else if (response && response.result && Array.isArray(response.result)) {
      processedData = response.result
    } else {
      console.warn('未知的排課資料格式:', response)
      processedData = []
    }
    
    scheduleData.value = processedData
    console.log('處理後的排課資料:', scheduleData.value)
    
    // 詳細分析第一筆資料的結構
    if (scheduleData.value.length > 0) {
      const firstItem = scheduleData.value[0]
      console.log('第一筆排課資料詳細結構:', firstItem)
      console.log('可用的所有欄位:', Object.keys(firstItem))
      
      // 檢查各種可能的課程名稱欄位
      const nameFields = ['courseName', 'course_name', 'subjectName', 'subject_name', 'name', 'title', 'subject', 'className', 'class_name']
      nameFields.forEach(field => {
        if (firstItem[field]) {
          console.log(`找到課程名稱欄位 ${field}:`, firstItem[field])
        }
      })
      
      // 檢查教師ID欄位
      const teacherFields = ['teacherId', 'teacher_id', 'instructorId', 'instructor_id', 'userId', 'user_id']
      teacherFields.forEach(field => {
        if (firstItem[field]) {
          console.log(`找到教師ID欄位 ${field}:`, firstItem[field])
        }
      })
      
      // 檢查時間欄位
      const timeFields = ['startTime', 'start_time', 'beginTime', 'endTime', 'end_time', 'finishTime', 'dayOfWeek', 'day_of_week', 'day']
      timeFields.forEach(field => {
        if (firstItem[field]) {
          console.log(`找到時間欄位 ${field}:`, firstItem[field])
        }
      })
    }
    
  } catch (error) {
    console.error('載入排課資料失敗:', error)
    scheduleData.value = []
  } finally {
    loadingSchedule.value = false
  }
}

// 新的取得教師本週課程函數
function getTeacherWeeklyCourses(teacherId) {
  if (!scheduleData.value || !Array.isArray(scheduleData.value) || scheduleData.value.length === 0) {
    console.log('無排課資料或資料格式錯誤')
    return []
  }
  
  console.log('查詢教師課程，教師ID:', teacherId)
  console.log('可用排課資料筆數:', scheduleData.value.length)
  
  const teacherCourses = scheduleData.value.filter(schedule => {
    // 擴大教師ID欄位搜尋範圍
    const possibleTeacherIds = [
      schedule.teacherId,
      schedule.teacher_id,
      schedule.instructorId,
      schedule.instructor_id,
      schedule.userId,
      schedule.user_id,
      schedule.memberId,
      schedule.member_id
    ]
    
    // 檢查嵌套物件中的教師ID
    if (schedule.teacher) {
      if (schedule.teacher.id) possibleTeacherIds.push(schedule.teacher.id)
      if (schedule.teacher.userId) possibleTeacherIds.push(schedule.teacher.userId)
    }
    if (schedule.instructor) {
      if (schedule.instructor.id) possibleTeacherIds.push(schedule.instructor.id)
      if (schedule.instructor.userId) possibleTeacherIds.push(schedule.instructor.userId)
    }
    if (schedule.member) {
      if (schedule.member.id) possibleTeacherIds.push(schedule.member.id)
    }
    
    // 更靈活的ID比對
    const isMatch = possibleTeacherIds.some(id => {
      if (id === null || id === undefined) return false
      return id == teacherId || id === teacherId || String(id) === String(teacherId)
    })
    
    if (isMatch) {
      console.log('找到匹配的課程:', {
        scheduleId: schedule.id,
        matchedTeacherId: possibleTeacherIds.find(id => 
          id == teacherId || id === teacherId || String(id) === String(teacherId)
        ),
        courseName: formatCourseName(schedule),
        schedule: schedule
      })
    }
    
    return isMatch
  })
  
  console.log(`教師 ${teacherId} 的課程數量:`, teacherCourses.length)
  console.log(`教師 ${teacherId} 的課程列表:`, teacherCourses)
  
  return teacherCourses
}

// 新的取得教師今日課程函數
function getTeacherTodayCourses(teacherId) {
  if (!scheduleData.value || !Array.isArray(scheduleData.value) || scheduleData.value.length === 0) {
    return []
  }
  
  const today = new Date()
  const todayDateString = today.toISOString().split('T')[0] // 2025-08-21
  
  console.log(`查詢今日課程，今日日期: ${todayDateString}`)
  
  const teacherCourses = getTeacherWeeklyCourses(teacherId)
  
  const todayCourses = teacherCourses.filter(schedule => {
    // 檢查多種可能的日期欄位名稱
    const dateFields = [
      'lessonDate',    // 從你的資料看到這個欄位
      'date', 
      'courseDate', 
      'course_date', 
      'scheduleDate', 
      'schedule_date'
    ]
    
    for (const field of dateFields) {
      if (schedule[field]) {
        const courseDate = String(schedule[field]).split('T')[0]
        console.log(`比對日期: ${field} = ${courseDate} vs ${todayDateString}`)
        
        if (courseDate === todayDateString) {
          console.log(`找到今日課程，透過 ${field} 欄位匹配`)
          return true
        }
      }
    }
    
    return false
  })
  
  console.log(`教師 ${teacherId} 今日課程數量:`, todayCourses.length)
  return todayCourses
}

// 格式化課程名稱
function formatCourseName(course) {
 console.log('正在格式化課程，完整物件:', JSON.stringify(course, null, 2))
 
 // 如果課程物件是 Proxy，先嘗試訪問其屬性
 let actualCourse = course
 
 // 檢查是否為 Proxy 物件，如果是則嘗試轉換
 if (course && typeof course === 'object' && course.constructor.name === 'Object') {
   try {
     // 嘗試序列化和反序列化來解除 Proxy
     actualCourse = JSON.parse(JSON.stringify(course))
     console.log('解除 Proxy 後的課程物件:', actualCourse)
   } catch (e) {
     console.log('無法解除 Proxy，使用原始物件')
     actualCourse = course
   }
 }
 
 // 擴大搜尋範圍，包含更多可能的欄位名稱
 const possibleNameFields = [
   'courseName', 'course_name', 
   'subjectName', 'subject_name', 
   'className', 'class_name',
   'name', 'title', 'subject',
   'courseTitle', 'course_title',
   'lessonName', 'lesson_name',
   'topicName', 'topic_name',
   'displayName', 'display_name'
 ]
 
 let courseName = null
 
 // 嘗試找到課程名稱
 for (const field of possibleNameFields) {
   const value = actualCourse[field]
   console.log(`檢查欄位 ${field}:`, value, typeof value)
   
   if (value !== null && value !== undefined) {
     // 處理字串類型
     if (typeof value === 'string' && value.trim()) {
       courseName = value.trim()
       console.log(`找到課程名稱，欄位: ${field}, 值: ${courseName}`)
       break
     }
     // 處理數字類型（可能是課程編號）
     else if (typeof value === 'number') {
       courseName = `課程 ${value}`
       console.log(`找到數字課程名稱，欄位: ${field}, 值: ${courseName}`)
       break
     }
     // 處理物件類型
     else if (typeof value === 'object' && value.name) {
       courseName = value.name
       console.log(`從物件中找到課程名稱，欄位: ${field}.name, 值: ${courseName}`)
       break
     }
   }
 }
 
 // 如果還是找不到，檢查嵌套物件
 if (!courseName) {
   const nestedFields = [
     ['course', 'name'],
     ['course', 'title'],
     ['subject', 'name'],
     ['subject', 'title'],
     ['class', 'name'],
     ['class', 'title'],
     ['lesson', 'name'],
     ['lesson', 'title']
   ]
   
   for (const [parent, child] of nestedFields) {
     if (actualCourse[parent] && actualCourse[parent][child]) {
       const value = actualCourse[parent][child]
       if (typeof value === 'string' && value.trim()) {
         courseName = value.trim()
         console.log(`從嵌套物件找到課程名稱: ${parent}.${child} = ${courseName}`)
         break
       }
     }
   }
 }
 
 // 如果仍然找不到，嘗試使用其他標識
 if (!courseName) {
   // 嘗試使用課程ID
   if (actualCourse.courseId) {
     courseName = `課程 ${actualCourse.courseId}`
     console.log('使用 courseId 作為名稱:', courseName)
   }
   else if (actualCourse.id) {
     courseName = `課程 ${actualCourse.id}`
     console.log('使用 id 作為名稱:', courseName)
   }
   // 嘗試組合科目和教師信息
   else if (actualCourse.subjectId || actualCourse.teacherId) {
     const subjectPart = actualCourse.subjectId ? `科目${actualCourse.subjectId}` : ''
     const teacherPart = actualCourse.teacherId ? `教師${actualCourse.teacherId}` : ''
     courseName = [subjectPart, teacherPart].filter(Boolean).join('-') || '未知課程'
     console.log('使用組合信息作為名稱:', courseName)
   }
   else {
     courseName = '未知課程'
     console.log('無法找到任何課程識別信息，使用預設值')
   }
 }
 
 // 移除教室相關資訊的處理
 if (courseName && typeof courseName === 'string') {
   courseName = courseName
     .replace(/[-\s]*教室\d+[-\s]*/g, '-')
     .replace(/[-\s]*教室[A-Za-z0-9]+[-\s]*/g, '-')
     .replace(/[-\s]*room\s*\d+[-\s]*/gi, '-')
     .replace(/[-\s]*room\s*[A-Za-z0-9]+[-\s]*/gi, '-')
     .replace(/^-+|-+$/g, '')
     .replace(/-{2,}/g, '-')
   
   console.log('移除教室資訊後的課程名稱:', courseName)
 }
 
 return courseName
}

// 格式化課程時間
function formatCourseTime(course) {
  console.log('格式化課程時間，原始資料:', course)
  
  // 解除可能的 Proxy
  let actualCourse = course
  try {
    actualCourse = JSON.parse(JSON.stringify(course))
  } catch (e) {
    actualCourse = course
  }
  
  // 擴大時間欄位搜尋範圍
  const dayFields = ['dayOfWeek', 'day_of_week', 'day', 'weekday', 'week_day', 'dayName', 'day_name']
  const startTimeFields = ['startTime', 'start_time', 'beginTime', 'begin_time', 'fromTime', 'from_time', 'timeStart', 'time_start']
  const endTimeFields = ['endTime', 'end_time', 'finishTime', 'finish_time', 'toTime', 'to_time', 'timeEnd', 'time_end']
  
  let dayOfWeek = null
  let startTime = null
  let endTime = null
  
  // 找到星期
  for (const field of dayFields) {
    const value = actualCourse[field]
    if (value !== null && value !== undefined) {
      dayOfWeek = value
      console.log(`找到星期欄位 ${field}:`, value)
      break
    }
  }
  
  // 找到開始時間
  for (const field of startTimeFields) {
    const value = actualCourse[field]
    if (value !== null && value !== undefined) {
      startTime = value
      console.log(`找到開始時間欄位 ${field}:`, value)
      break
    }
  }
  
  // 找到結束時間
  for (const field of endTimeFields) {
    const value = actualCourse[field]
    if (value !== null && value !== undefined) {
      endTime = value
      console.log(`找到結束時間欄位 ${field}:`, value)
      break
    }
  }
  
  console.log('時間解析結果:', { dayOfWeek, startTime, endTime })
  
  const formattedDay = formatDayOfWeek(dayOfWeek)
  const formattedStartTime = formatTime(startTime)
  const formattedEndTime = formatTime(endTime)
  
  if (formattedDay && formattedStartTime && formattedEndTime) {
    return `${formattedDay} ${formattedStartTime}-${formattedEndTime}`
  } else if (formattedDay) {
    return formattedDay
  } else if (formattedStartTime && formattedEndTime) {
    return `${formattedStartTime}-${formattedEndTime}`
  } else {
    return ''
  }
}

// 格式化星期
function formatDayOfWeek(day) {
  if (!day) return ''
  
  const dayMap = {
    '1': '週一', '2': '週二', '3': '週三', '4': '週四', '5': '週五', '6': '週六', '7': '週日',
    'Monday': '週一', 'Tuesday': '週二', 'Wednesday': '週三', 
    'Thursday': '週四', 'Friday': '週五', 'Saturday': '週六', 'Sunday': '週日',
    '週一': '週一', '週二': '週二', '週三': '週三', '週四': '週四', 
    '週五': '週五', '週六': '週六', '週日': '週日',
    '一': '週一', '二': '週二', '三': '週三', '四': '週四', 
    '五': '週五', '六': '週六', '日': '週日'
  }
  
  return dayMap[day] || day
}

// 格式化時間
function formatTime(time) {
  if (!time) return ''
  
  if (typeof time === 'string' && /^\d{2}:\d{2}/.test(time)) {
    return time.substring(0, 5)
  }
  
  try {
    if (time.includes('T')) {
      return new Date(time).toLocaleTimeString('zh-TW', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: false 
      })
    }
    return time
  } catch {
    return time
  }
}

// 格式化教室
function formatClassroom(course) {
  console.log('格式化教室，原始資料:', course)
  
  // 解除可能的 Proxy
  let actualCourse = course
  try {
    actualCourse = JSON.parse(JSON.stringify(course))
  } catch (e) {
    actualCourse = course
  }
  
  const classroomFields = [
    'classroom', 'classroomName', 'classroom_name',
    'room', 'roomName', 'room_name',
    'location', 'venue', 'place',
    'classroomId', 'classroom_id', 'roomId', 'room_id'
  ]
  
  for (const field of classroomFields) {
    const value = actualCourse[field]
    console.log(`檢查教室欄位 ${field}:`, value, typeof value)
    
    if (value !== null && value !== undefined) {
      if (typeof value === 'string' && value.trim()) {
        console.log(`找到教室，欄位: ${field}, 值: ${value}`)
        return value.trim()
      } else if (typeof value === 'number') {
        const roomName = `教室 ${value}`
        console.log(`找到數字教室，欄位: ${field}, 值: ${roomName}`)
        return roomName
      } else if (typeof value === 'object' && value.name) {
        console.log(`從物件找到教室，欄位: ${field}.name, 值: ${value.name}`)
        return value.name
      }
    }
  }
  
  // 檢查嵌套物件
  if (actualCourse.classroom && actualCourse.classroom.name) {
    return actualCourse.classroom.name
  }
  if (actualCourse.room && actualCourse.room.name) {
    return actualCourse.room.name
  }
  
  console.log('未找到教室資訊')
  return '教室待定'
}

// 計算教師本週總時數
function calculateTeacherWeeklyHours(teacherId) {
  const courses = getTeacherWeeklyCourses(teacherId)
  
  if (!courses.length) return 0
  
  const totalHours = courses.reduce((total, course) => {
    const startTime = course.startTime || course.start_time || course.beginTime
    const endTime = course.endTime || course.end_time || course.finishTime
    
    if (startTime && endTime) {
      try {
        const start = new Date(`2000-01-01T${startTime}`)
        const end = new Date(`2000-01-01T${endTime}`)
        const hours = (end - start) / (1000 * 60 * 60)
        return total + Math.max(0, hours)
      } catch {
        return total + 1
      }
    }
    
    return total + 1
  }, 0)
  
  return Math.round(totalHours * 10) / 10
}

// 開發環境模擬資料
function generateMockScheduleData() {
  return [
    {
      id: 1,
      teacherId: selectedTeacher.value?.id,
      courseName: '數學基礎',
      subjectName: '代數',
      dayOfWeek: '週一',
      startTime: '09:00',
      endTime: '10:30',
      classroom: 'A101'
    },
    {
      id: 2,
      teacherId: selectedTeacher.value?.id,
      courseName: '數學進階',
      subjectName: '幾何',
      dayOfWeek: '週三',
      startTime: '14:00',
      endTime: '15:30',
      classroom: 'A102'
    }
  ]
}

function openTeacherDetailModal(teacherId) {
  const teacher = teacherList.value.find(t => t.id === teacherId)
  if (teacher) {
    selectedTeacher.value = teacher
    showDetailModal.value = true
    
    loadScheduleData()
    
    if (!teacherProfiles.value[teacherId]) {
      loadTeacherProfile(teacherId)
    }
  }
}

function closeDetailModal() {
  showDetailModal.value = false
  selectedTeacher.value = null
}

function loadTeacherList() {
  console.log('=== 開始載入教師列表 ===')
  
  loading.value = true
  error.value = null

  const params = { role: 'teacher' }

  fetchMemberList(params)
    .then(data => {
      console.log('教師列表 API 回應:', data)
      
      let teacherData = []
      if (Array.isArray(data)) {
        teacherData = data
      } else if (data && Array.isArray(data.data)) {
        teacherData = data.data
      } else if (data && data.message === '查詢成功' && Array.isArray(data.data)) {
        teacherData = data.data
      } else {
        throw new Error('數據格式錯誤：期望陣列格式')
      }
      
      teacherList.value = teacherData
      console.log('=== 載入完成，共 ' + teacherData.length + ' 位教師 ===')

      setTimeout(() => {
        preloadTeacherAvatars()
        loadAllTeacherProfiles()
      }, 100)
    })
    .catch(err => {
      console.error('=== 載入教師列表失敗 ===', err)
      let errorMessage = '載入教師資料失敗'
      if (err.response?.status === 401) {
        router.push('/login')
        return
      } else if (err.response?.status === 403) {
        errorMessage = '沒有權限查看教師資料'
      } else if (err.message) {
        errorMessage = err.message
      }
      error.value = errorMessage
      showToast(errorMessage, 'error')
    })
    .finally(() => {
      loading.value = false
    })
}

function performSearch() {
  console.log('執行搜尋:', searchFilters)
  currentPage.value = 1
}

function clearSearch() {
  searchFilters.name = ''
  searchFilters.specialty = ''
  searchFilters.gender = ''
  searchFilters.status = ''
  currentPage.value = 1
}

function handleEnterKey(event) {
  if (event.key === 'Enter') {
    performSearch()
  }
}

function viewTeacher(teacherId) {
  console.log('檢視教師:', teacherId)
  router.push(`/profile?id=${teacherId}`)
}

function editTeacher(teacherId) {
  console.log('編輯教師:', teacherId)
  showToast('編輯功能開發中...', 'info')
}

function getStatusClass(isActive) {
  return {
    'status-active': isActive,
    'status-inactive': !isActive
  }
}

function calculateWorkYears(hireDate) {
  if (!hireDate) return 0
  
  try {
    const hire = new Date(hireDate)
    const now = new Date()
    const years = (now - hire) / (1000 * 60 * 60 * 24 * 365.25)
    return Math.max(0, Math.round(years * 10) / 10)
  } catch (e) {
    return 0
  }
}

function getStatusValue(status) {
  return status === true || status === 'true' || status === 1 || status === '1' || status === 'active'
}

function formatDate(dateString) {
  if (!dateString) return '-'
  try {
    const date = new Date(dateString)
    return date.toLocaleDateString('zh-TW', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })
  } catch (e) {
    return dateString
  }
}

const showToast = (message, type = 'info') => {
  const id = ++toastId.value
  toastMessages.value.push({
    id,
    text: message,
    type
  })
  setTimeout(() => removeToast(id), type === 'error' ? 5000 : 3000)
}

const removeToast = (id) => {
  const index = toastMessages.value.findIndex(msg => msg.id === id)
  if (index > -1) {
    toastMessages.value.splice(index, 1)
  }
}

// 獲取教師頭像 URL
const getTeacherAvatar = (teacherId) => {
  // 如果已有快取的頭像 URL，直接返回
  if (teacherAvatars.value[teacherId] && !avatarErrors.value[teacherId]) {
    return teacherAvatars.value[teacherId]
  }
  
  // 如果發生錯誤，返回預設頭像
  if (avatarErrors.value[teacherId]) {
    return defaultAvatarImg
  }
  
  // 生成動態頭像 URL
  if (teacherId) {
    const avatarUrl = `${API_BASE_URL}/api/member/avatar?id=${teacherId}&v=${Date.now()}`
    teacherAvatars.value[teacherId] = avatarUrl
    return avatarUrl
  }
  
  return 'https://i.pravatar.cc/64?img=1'
}

// 頭像載入錯誤處理
const handleAvatarError = (teacherId) => {
  console.log(`教師 ${teacherId} 頭像載入失敗，使用預設頭像`)
  avatarErrors.value[teacherId] = true
  teacherAvatars.value[teacherId] = defaultAvatarImg
}

// 更新教師頭像
const updateTeacherAvatar = (teacherId) => {
  if (teacherId) {
    // 清除錯誤狀態
    avatarErrors.value[teacherId] = false
    // 生成新的頭像 URL（添加時間戳避免快取）
    teacherAvatars.value[teacherId] = `${API_BASE_URL}/api/member/avatar?id=${teacherId}&v=${Date.now()}`
  }
}

// 預載入教師頭像
const preloadTeacherAvatars = () => {
  teacherList.value.forEach(teacher => {
    if (teacher.id && !teacherAvatars.value[teacher.id]) {
      loadingAvatars.value[teacher.id] = true
      
      // 創建 Image 對象來預載入頭像
      const img = new Image()
      img.onload = () => {
        loadingAvatars.value[teacher.id] = false
      }
      img.onerror = () => {
        loadingAvatars.value[teacher.id] = false
        handleAvatarError(teacher.id)
      }
      img.src = getTeacherAvatar(teacher.id)
    }
  })
}

// 監聽頭像更新事件
const handleAvatarUpdate = (event) => {
  if (event.detail && event.detail.userId) {
    updateTeacherAvatar(event.detail.userId)
  }
}


onMounted(() => {
  console.log('=== 頁面載入完成 ===')

  const token = localStorage.getItem('jwtToken')
  if (!token) {
    showToast('請先登入', 'error')
    setTimeout(() => router.push('/login'), 2000)
    return
  }

  try {
    const payload = parseJwt(token)
    if (!payload) {
      localStorage.removeItem('jwtToken')
      showToast?.('請先登入', 'error')
      router.replace('/login')
      return
    }

    const currentTime = Math.floor(Date.now() / 1000)
    
    if (payload.exp < currentTime) {
      showToast('登入已過期，請重新登入', 'error')
      localStorage.removeItem('jwtToken')
      setTimeout(() => router.push('/login'), 2000)
      return
    }

    const permissions = payload.permissions || []
    if (!permissions.includes('user.manage') && 
        !permissions.includes('student.manage') &&
        !permissions.includes('system.settings.manage')) {
      showToast('您沒有權限查看此頁面', 'error')
      setTimeout(() => router.push('/'), 2000)
      return
    }

  } catch (e) {
    console.error('Token 解析失敗:', e)
    showToast('登入資訊錯誤，請重新登入', 'error')
    setTimeout(() => router.push('/login'), 2000)
    return
  }

  window.addEventListener('avatar-updated', handleAvatarUpdate)

  setTimeout(() => {
    loadTeacherList()
    loadScheduleData()
  }, 100)
})

onUnmounted(() => {
  // 移除頭像更新事件監聽器
  window.removeEventListener('avatar-updated', handleAvatarUpdate)
})
</script>

<style scoped>
.status-active {
  color: #10b981;
  font-weight: 500;
}

.status-inactive {
  color: #ef4444;
  font-weight: 500;
}

.teacher-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: linear-gradient(135deg, #1e40af 0%, #1e3a8a 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: bold;
  font-size: 18px;
}

.card-info-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #f3f4f6;
}

.card-info-row:last-child {
  border-bottom: none;
}

.card-actions {
  display: flex;
  gap: 8px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #f3f4f6;
}

.card-actions .base-button {
  flex: 1;
}

.stat-small {
  font-size: 12px;
}

@media (max-width: 768px) {
  .search-filters {
    flex-direction: column;
    gap: 16px;
  }
  
  .search-filters > div {
    min-width: auto;
    width: 100%;
  }
  
  .view-toggle {
    flex-direction: column;
    gap: 8px;
  }
}
</style>