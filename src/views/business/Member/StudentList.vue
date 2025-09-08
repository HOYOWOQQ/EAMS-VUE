<template>
  <div>
    <!-- 頁面標題 -->
    <!-- <PageTitleBar title="學生管理">
      <template #actions>
      </template>
    </PageTitleBar> -->

    <!-- 統計面板區域 - 使用 StatCard 組件 -->
    <BaseSection style="margin-bottom: 24px;">
      <template #header>
        <h3 style="margin: 0; font-size: 16px; font-weight: 600; color: #374151;">📊 學生統計概覽</h3>
      </template>
      
      <!-- 統計面板載入狀態 -->
      <div v-if="loading" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px;">
        <div v-for="n in 5" :key="n" style="text-align: center; padding: 20px; background: white; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          <Skeleton height="32px" width="60px" style="margin: 0 auto 8px;" />
          <Skeleton height="14px" width="80px" style="margin: 0 auto;" />
        </div>
      </div>

      <!-- 使用 StatCard 組件 - 更新為5張卡片 -->
      <div v-else style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px;">
        <StatCard 
          :value="studentStats.total" 
          label="學生總數" 
          color="blue" 
        />
        <StatCard 
          :value="studentStats.male" 
          label="男學生" 
          color="blue"
        />
        <StatCard 
          :value="studentStats.female" 
          label="女學生" 
          color="red"
        />
        <StatCard 
          :value="studentStats.verified" 
          label="已驗證學生" 
          color="green"
        />
        <StatCard 
          :value="studentStats.unverified" 
          label="未驗證學生" 
          color="yellow"
        />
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
            placeholder="請輸入學生姓名"
            @keypress="handleEnterKey"
          />
        </div>

        <div style="min-width: 120px;">
          <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">年級</label>
          <BaseSelect
            v-model="searchFilters.grade"
            :options="gradeFilterOptions"
            placeholder="請選擇"
            @change="performSearch"
          />
        </div>

        <div style="min-width: 120px;">
          <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">狀態</label>
          <BaseSelect
            v-model="searchFilters.status"
            :options="statusFilterOptions"
            placeholder="請選擇"
            @change="performSearch"
          />
        </div>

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

    <!-- 學生列表區域 - 使用 DataTable 組件 -->
    <BaseSection style="margin-bottom: 24px;">
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center; width: 100%;">
          <h3 style="margin: 0; font-size: 16px; font-weight: 600; color: #374151;">👥 學生列表</h3>
        </div>
      </template>

      <!-- DataTable 組件 -->
      <DataTable
        :columns="tableColumns"
        :rows="paginatedStudents"
        :loading="loading"
        :empty-message="error || '沒有找到符合條件的學生'"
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
            color: getStudentDetail(row.id)?.gender === '男' ? '#3b82f6' : '#ec4899',
            fontWeight: '500'
          }">
            {{ getStudentDetail(row.id)?.gender || '-' }}
          </span>
        </template>

        <!-- 年級欄位 -->
        <template #grade="{ row }">
          <span style="background: #f3f4f6; padding: 4px 8px; border-radius: 4px; font-size: 12px;">
            {{ getGradeDisplay(getStudentDetail(row.id)?.grade) }}
          </span>
        </template>

        <!-- 入學日期欄位 -->
        <template #enrollDate="{ row }">
          <span style="font-weight: 500;">{{ formatDate(getStudentDetail(row.id)?.enrollDate) }}</span>
        </template>

        <!-- 帳號狀態欄位 -->
        <template #status="{ row }">
          <span :style="{ 
            color: getStatusValue(row.status) ? '#10b981' : '#ef4444',
            fontWeight: '500'
          }">
            {{ getStatusValue(row.status) ? '啟用' : '停用' }}
          </span>
        </template>

        <!-- 驗證狀態欄位 -->
        <template #verified="{ row }">
          <span :style="{ 
            color: getVerifiedValue(row.verified) ? '#10b981' : '#ef4444',
            fontWeight: '500'
          }">
            {{ getVerifiedValue(row.verified) ? '已驗證' : '未驗證' }}
          </span>
        </template>

        <!-- 操作欄位 -->
        <template #actions="{ row }">
          <div style="display: flex; gap: 8px;">
            <BaseButton 
              @click="openStudentDetailModal(row.id)" 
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
        v-if="filteredStudents.length > 0"
        :page="currentPage" 
        :pageSize="pageSize" 
        :total="filteredStudents.length"
        @update:page="handlePageChange"
      />
    </BaseSection>

    <!-- 學生詳情彈窗 -->
    <BaseModal :open="showDetailModal" @close="closeDetailModal" title="學生詳細資訊">
      <div v-if="selectedStudent" style="min-width: 800px; max-width: 1400px;">
        <!-- 彈窗標題區域 -->
<div style="display: flex; align-items: center; gap: 16px; margin-bottom: 24px; padding: 20px; background: linear-gradient(135deg, #475569 0%, #334155 100%); border-radius: 12px; color: white;">
  <!-- 學生頭像 -->
  <div style="position: relative;">
    <img 
      :src="getStudentAvatar(selectedStudent.id)" 
      :alt="selectedStudent.name"
      @error="handleAvatarError(selectedStudent.id)"
      style="width: 64px; height: 64px; border-radius: 50%; border: 3px solid rgba(255,255,255,0.3); object-fit: cover;"
    />
    <!-- 載入中遮罩 -->
    <div v-if="loadingAvatars[selectedStudent.id]" 
         style="position: absolute; top: 0; left: 0; width: 64px; height: 64px; border-radius: 50%; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center;">
      <div style="width: 20px; height: 20px; border: 2px solid #fff; border-top: 2px solid transparent; border-radius: 50%; animation: spin 1s linear infinite;"></div>
    </div>
  </div>
  
  <div>
    <h3 style="margin: 0; font-size: 24px; font-weight: 600;">{{ selectedStudent.name }}</h3>
    <p style="margin: 4px 0 0 0; font-size: 16px; opacity: 0.9;">{{ selectedStudent.account }}</p>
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
                <span style="font-weight: 500;">{{ getStudentDetail(selectedStudent.id)?.gender || '-' }}</span>
              </div>
              <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">
                <span style="color: #6b7280;">年級</span>
                <span style="font-weight: 500;">{{ getGradeDisplay(getStudentDetail(selectedStudent.id)?.grade) }}</span>
              </div>
              <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">
                <span style="color: #6b7280;">入學日期</span>
                <span style="font-weight: 500;">{{ formatDate(getStudentDetail(selectedStudent.id)?.enrollDate) }}</span>
              </div>
              <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">
                <span style="color: #6b7280;">生日</span>
                <span style="font-weight: 500;">{{ formatDate(getStudentDetail(selectedStudent.id)?.birthday) }}</span>
              </div>
              <div style="display: flex; justify-content: space-between; padding: 8px 0;">
                <span style="color: #6b7280;">聯絡電話</span>
                <span style="font-weight: 500;">{{ getStudentDetail(selectedStudent.id)?.phone || '-' }}</span>
              </div>
            </div>
          </BaseSection>

          <!-- 家長資訊卡片 -->
          <BaseSection padding="md">
            <template #header>
              <h5 style="margin: 0; font-size: 16px; font-weight: 600; color: #374151; display: flex; align-items: center; gap: 8px;">
                👨‍👩‍👧‍👦 家長資訊
              </h5>
            </template>
            
            <div v-if="loadingProfile">
              <Skeleton height="60px" width="100%" />
            </div>
            <div v-else style="space-y: 12px;">
              <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">
                <span style="color: #6b7280;">家長姓名</span>
                <span style="font-weight: 500;">{{ getStudentDetail(selectedStudent.id)?.guardianName || '-' }}</span>
              </div>
              <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">
                <span style="color: #6b7280;">家長電話</span>
                <span style="font-weight: 500;">{{ getStudentDetail(selectedStudent.id)?.guardianPhone || '-' }}</span>
              </div>
              <div style="display: flex; justify-content: space-between; padding: 8px 0;">
                <span style="color: #6b7280;">住址</span>
                <span style="font-weight: 500; text-align: right; max-width: 200px; word-break: break-all;">{{ getStudentDetail(selectedStudent.id)?.address || '-' }}</span>
              </div>
            </div>
          </BaseSection>

          <!-- 出席狀況卡片 -->
          <!-- 替換您現有的出席狀況 BaseSection -->
<BaseSection padding="md">
  <template #header>
    <h5 style="margin: 0; font-size: 16px; font-weight: 600; color: #374151; display: flex; align-items: center; gap: 8px;">
      📚 出席狀況
    </h5>
  </template>
  
  <div v-if="loadingLearningStats">
    <Skeleton height="20px" width="100%" style="margin-bottom: 8px;" />
    <Skeleton height="20px" width="100%" style="margin-bottom: 8px;" />
    <Skeleton height="20px" width="100%" style="margin-bottom: 8px;" />
    <Skeleton height="20px" width="100%" />
  </div>
  <div v-else style="space-y: 12px;">
    <!-- 出席率 - 突出顯示 -->
    <div style="background: linear-gradient(135deg, #475569 0%, #374151 100%); padding: 20px; border-radius: 12px; text-align: center; margin-bottom: 16px; border: 1px solid #e2e8f0; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);">
      <div style="color: #f1f5f9; font-size: 28px; font-weight: 600;">{{ attendanceStats.attendanceRate }}%</div>
      <div style="color: #cbd5e1; font-size: 14px; margin-top: 6px; font-weight: 500;">出席率</div>
    </div>
    
    <!-- 圓餅圖區域 -->
    <div v-if="attendanceStats.total > 0" style="position: relative; height: 200px; margin-bottom: 16px;">
      <canvas ref="attendanceChart" style="max-width: 100%; max-height: 200px;"></canvas>
    </div>
    <div v-else style="text-align: center; padding: 40px; color: #6b7280;">
      <div style="font-size: 48px; margin-bottom: 16px;">📊</div>
      <div>尚無出席紀錄</div>
    </div>
    
    <!-- 圖例和數據 -->
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 16px;">
      <div style="display: flex; align-items: center; gap: 8px; padding: 8px; background: #f8fafc; border-radius: 6px;">
        <div style="width: 16px; height: 16px; background: #3b82f6; border-radius: 50%;"></div>
        <span style="font-size: 14px; color: #374151;">出席 {{ attendanceStats.present }} 次</span>
      </div>
      <div style="display: flex; align-items: center; gap: 8px; padding: 8px; background: #f8fafc; border-radius: 6px;">
        <div style="width: 16px; height: 16px; background: #ef4444; border-radius: 50%;"></div>
        <span style="font-size: 14px; color: #374151;">缺席 {{ attendanceStats.absent }} 次</span>
      </div>
      <div style="display: flex; align-items: center; gap: 8px; padding: 8px; background: #f8fafc; border-radius: 6px;">
        <div style="width: 16px; height: 16px; background: #f59e0b; border-radius: 50%;"></div>
        <span style="font-size: 14px; color: #374151;">遲到 {{ attendanceStats.late }} 次</span>
      </div>
      <div style="display: flex; align-items: center; gap: 8px; padding: 8px; background: #f8fafc; border-radius: 6px;">
        <div style="width: 16px; height: 16px; background: #8b5cf6; border-radius: 50%;"></div>
        <span style="font-size: 14px; color: #374151;">請假 {{ attendanceStats.leave }} 次</span>
      </div>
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
    <div v-if="getStudentDetail(selectedStudent.id)?.remark && getStudentDetail(selectedStudent.id)?.remark.trim()" style="background: #f8fafc; border-radius: 8px; padding: 16px;">
      <p style="margin: 0; line-height: 1.6; color: #374151;">{{ getStudentDetail(selectedStudent.id).remark }}</p>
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
import { ref, reactive, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import BaseSection from '@/components/base/BaseSection.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import DataTable from '@/components/base/DataTable.vue'
import PageTitleBar from '@/components/base/PageTitleBar.vue'
import Pagination from '@/components/base/Pagination.vue' // 新增引入 Pagination
import Skeleton from '@/components/base/Skeleton.vue'
import StatCard from '@/components/UI/StatCard.vue'

import defaultAvatarImg from '@/assets/images/default-avatar.jpg'

// 引入API
import { fetchMemberList, fetchMemberProfile } from '@/api/member/member.js'
// import { getAttendanceRecordsByStudent, getCoursesByStudent } from '@/api/attendance/attendance.js'

import { API_BASE_URL } from '@/config/api.js'

import axios from 'axios'

import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'

// 註冊 Chart.js 組件
ChartJS.register(ArcElement, Tooltip, Legend)

const attendanceChart = ref(null)
const chartInstance = ref(null)

// 2. 設定 axios 實例（與 myAttendance.vue 相同）
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: false,
  headers: { "Content-Type": "application/json" },
})

// 出站：自動帶 Authorization
api.interceptors.request.use((cfg) => {
  const token =
    localStorage.getItem("accessToken") || localStorage.getItem("jwtToken")
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

// 入站：擋 401 → 導回登入
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) router.push("/login")
    return Promise.reject(err)
  }
)

// 3. 統計計算函數（與 myAttendance.vue 相同邏輯）
const calculateAttendanceStats = (attendanceData) => {
  const stats = { present: 0, absent: 0, late: 0, leave: 0 }
  
  for (const record of attendanceData) {
    if (record.status === "ATTEND") stats.present++
    else if (record.status === "ABSENT") stats.absent++
    else if (record.status === "LATE") stats.late++
    else if (record.status === "LEAVE") stats.leave++
  }
  
  const total = stats.present + stats.absent + stats.late + stats.leave
  const attendanceRate = total > 0 ? Math.round((stats.present / total) * 100) : 0
  
  return {
    ...stats,
    total,
    attendanceRate
  }
}

const router = useRouter()

// 狀態管理
const loading = ref(false)
const error = ref(null)
const studentList = ref([])
const toastMessages = ref([])
const toastId = ref(0)

// 新增：分頁相關狀態
const currentPage = ref(1)
const pageSize = ref(10) // 每頁顯示10筆資料

// 彈窗相關狀態
const showDetailModal = ref(false)
const selectedStudent = ref(null)

// 學生個人資料數據 - 與教師頁面保持一致
const studentProfiles = ref({})
const loadingProfile = ref(false)

// 新增：學習統計相關狀態
const studentLearningStats = ref({})
const loadingLearningStats = ref(false)

// 權限檢查
const sessionPosition = ref('')

// 添加頭像相關的狀態管理
const studentAvatars = ref({}) // 存儲學生頭像 URL
const loadingAvatars = ref({}) // 頭像載入狀態
const avatarErrors = ref({}) // 頭像錯誤狀態

// 表格欄位定義
const tableColumns = ref([
  { key: 'account', label: '帳號' },
  { key: 'name', label: '姓名' },
  { key: 'gender', label: '性別' },
  { key: 'grade', label: '年級' },
  { key: 'enrollDate', label: '入學日期' },
  { key: 'status', label: '帳號狀態' },
  { key: 'verified', label: '驗證狀態' },
  { key: 'actions', label: '操作' }
])

// 搜尋條件
const searchFilters = reactive({
  name: '',
  grade: '',
  gender: '',
  status: ''
})

// 篩選選項
const gradeFilterOptions = [
  { value: '', label: '全部年級' },
  { value: '1', label: '一年級' },
  { value: '2', label: '二年級' },
  { value: '3', label: '三年級' }
]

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

// 創建圓餅圖的函數
const createAttendanceChart = () => {
  if (!attendanceChart.value || attendanceStats.value.total === 0) return

  // 如果已有圖表實例，先銷毀
  if (chartInstance.value) {
    chartInstance.value.destroy()
  }

  const ctx = attendanceChart.value.getContext('2d')
  
  const data = {
    labels: ['出席', '缺席', '遲到', '請假'],
    datasets: [{
      data: [
        attendanceStats.value.present,
        attendanceStats.value.absent,
        attendanceStats.value.late,
        attendanceStats.value.leave
      ],
      backgroundColor: [
        '#3b82f6', // 藍色 - 出席
        '#ef4444', // 紅色 - 缺席
        '#f59e0b', // 黃色 - 遲到
        '#8b5cf6'  // 紫色 - 請假
      ],
      borderColor: [
        '#2563eb',
        '#dc2626',
        '#d97706',
        '#7c3aed'
      ],
      borderWidth: 2,
      hoverBorderWidth: 3,
      hoverOffset: 4
    }]
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false // 我們使用自定義圖例
      },
      tooltip: {
        callbacks: {
          label: function(context) {
            const label = context.label
            const value = context.parsed
            const total = attendanceStats.value.total
            const percentage = total > 0 ? Math.round((value / total) * 100) : 0
            return `${label}: ${value} 次 (${percentage}%)`
          }
        }
      }
    }
  }

  chartInstance.value = new ChartJS(ctx, {
    type: 'pie',
    data: data,
    options: options
  })
}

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
    console.error('⚠ Token 解析失敗:', e)
    return null
  }
}

// 修正：取得學生詳細資料 - 與教師頁面相同方式
function getStudentDetail(studentId) {
  const profile = studentProfiles.value[studentId]
  if (!profile) return {}
  
  // 根據 API 回應格式，正確提取學生資料
  // profile 結構: { member: {...}, student: {...} }
  return {
    // 基本資料從 member 中取得
    phone: profile.member?.phone,
    // 學生特有資料從 student 中取得
    gender: profile.student?.gender,
    birthday: profile.student?.birthday,
    grade: profile.student?.grade,
    enrollDate: profile.student?.enrollDate,
    guardianName: profile.student?.guardianName,
    guardianPhone: profile.student?.guardianPhone,
    address: profile.student?.address,
    remark: profile.student?.remark
  }
}

// 修正：載入學生個人資料 - 與教師頁面相同方式
function loadStudentProfile(studentId) {
  if (studentProfiles.value[studentId]) {
    return // 已載入過
  }
  
  loadingProfile.value = true
  
  fetchMemberProfile({ id: studentId })
    .then(data => {
      console.log(`學生 ${studentId} 個人資料:`, data)
      // 正確保存完整的 profile 數據結構
      studentProfiles.value[studentId] = data
    })
    .catch(err => {
      console.error(`載入學生 ${studentId} 個人資料失敗:`, err)
      studentProfiles.value[studentId] = {} // 設置空物件避免重複請求
    })
    .finally(() => {
      loadingProfile.value = false
    })
}

// 修正：批量載入所有學生的個人資料 - 與教師頁面相同方式
function loadAllStudentProfiles() {
  console.log('開始批量載入學生詳細資料...')
  const promises = studentList.value.map(student => {
    if (!studentProfiles.value[student.id]) {
      return fetchMemberProfile({ id: student.id })
        .then(data => {
          console.log(`載入學生 ${student.name} 的詳細資料:`, data)
          // 保存完整數據結構
          studentProfiles.value[student.id] = data
        })
        .catch(err => {
          console.error(`載入學生 ${student.name} 的詳細資料失敗:`, err)
          studentProfiles.value[student.id] = {} // 設置空物件
        })
    }
    return Promise.resolve()
  })

  Promise.all(promises).then(() => {
    console.log('所有學生詳細資料載入完成')
    console.log('studentProfiles:', studentProfiles.value)
  })
}

// 載入學生學習統計
async function loadStudentLearningStats(studentId) {
  loadingLearningStats.value = true
  
  try {
    console.log(`開始載入學生 ${studentId} 的出席統計`)
    
    let attendanceData = []
    let stats = { present: 0, absent: 0, late: 0, leave: 0, total: 0, attendanceRate: 0 }
    
    try {
      // 方案 1: 嘗試使用現有 API
      const response = await getAttendanceRecordsByStudent({ studentId: studentId })
      attendanceData = Array.isArray(response) ? response : (response?.data || [])
      stats = calculateAttendanceStats(attendanceData)
    } catch (apiError) {
      console.log('getAttendanceRecordsByStudent 失敗，嘗試備用方案')
      
      try {
        // 方案 2: 使用 studentsearch API
        const { data: payload } = await api.get("/api/attendance/studentsearch", {
          params: { studentId: studentId }
        })
        
        console.log(`API 返回數據結構:`, payload)
        
        // 檢查返回的是否已經是統計數據
        if (payload && typeof payload === 'object' && 'totalAttendance' in payload) {
          // 直接使用返回的統計數據
          stats = {
            present: payload.totalAttendance || 0,
            absent: payload.absentCount || 0,
            late: payload.lateCount || 0,
            leave: payload.leaveCount || 0,
            total: (payload.totalAttendance || 0) + (payload.absentCount || 0) + 
                   (payload.lateCount || 0) + (payload.leaveCount || 0),
            attendanceRate: payload.attendanceRate ? 
              parseInt(payload.attendanceRate.replace('%', '')) : 0
          }
          console.log('使用 API 直接返回的統計數據:', stats)
        } else {
          // 原有的陣列處理邏輯
          const result = payload?.data ?? payload ?? []
          attendanceData = Array.isArray(result) ? result : []
          stats = calculateAttendanceStats(attendanceData)
        }
      } catch (directApiError) {
        throw directApiError
      }
    }
    
    attendanceStats.value = stats
    
    studentLearningStats.value = {
      totalAttendance: stats.present,
      absentCount: stats.absent,
      attendanceRate: stats.attendanceRate + '%'
    }
    
    console.log('最終統計結果:', stats)
    
  } catch (error) {
    console.error('載入統計失敗:', error)
    // 設置預設值
    attendanceStats.value = {
      present: 0, absent: 0, late: 0, leave: 0, total: 0, attendanceRate: 0
    }
    studentLearningStats.value = {
      totalAttendance: 0, absentCount: 0, attendanceRate: '0%'
    }
    showToast(`載入出席統計失敗: ${error.message}`, 'error')
  } finally {
    loadingLearningStats.value = false
  }

  // 等待 DOM 更新後創建圖表
await nextTick()
setTimeout(() => {
  createAttendanceChart()
}, 100)
}

// 學生統計數據 - 修正：使用詳細資料計算統計
const studentStats = computed(() => {
  const total = studentList.value.length
  
  // 修正：從正確的路徑取得學生詳細資料
  const profileValues = Object.values(studentProfiles.value)
  const male = profileValues.filter(p => p?.student?.gender === '男').length
  const female = profileValues.filter(p => p?.student?.gender === '女').length
  const verified = studentList.value.filter(s => getVerifiedValue(s.verified)).length
  const unverified = total - verified
  
  const gradeStats = {}
  profileValues.forEach(p => {
    const grade = p?.student?.grade || '未分配'
    gradeStats[grade] = (gradeStats[grade] || 0) + 1
  })

  return {
    total,
    male,
    female,
    verified,
    unverified,
    gradeStats
  }
})

// 篩選後的學生列表 - 修正：使用詳細資料進行篩選
const filteredStudents = computed(() => {
  let filtered = [...studentList.value]

  // 姓名搜尋
  if (searchFilters.name) {
    filtered = filtered.filter(s => 
      s.name && s.name.toLowerCase().includes(searchFilters.name.toLowerCase())
    )
  }

  // 修正：年級篩選 - 從正確路徑篩選
  if (searchFilters.grade) {
    filtered = filtered.filter(s => {
      const profile = studentProfiles.value[s.id]
      return profile?.student?.grade?.toString() === searchFilters.grade
    })
  }

  // 修正：性別篩選 - 從正確路徑篩選
  if (searchFilters.gender) {
    filtered = filtered.filter(s => {
      const profile = studentProfiles.value[s.id]
      return profile?.student?.gender === searchFilters.gender
    })
  }

  // 狀態篩選
  if (searchFilters.status) {
    if (searchFilters.status === 'active') {
      filtered = filtered.filter(s => getStatusValue(s.status))
    } else if (searchFilters.status === 'inactive') {
      filtered = filtered.filter(s => !getStatusValue(s.status))
    }
  }

  return filtered
})

// 新增：計算當前頁要顯示的資料
const paginatedStudents = computed(() => {
  const startIndex = (currentPage.value - 1) * pageSize.value
  const endIndex = startIndex + pageSize.value
  return filteredStudents.value.slice(startIndex, endIndex)
})

// 新增：處理頁面變更
function handlePageChange(page) {
  currentPage.value = page
}

// 新增：打開學生詳情彈窗
function openStudentDetailModal(studentId) {
  const student = studentList.value.find(s => s.id === studentId)
  if (student) {
    selectedStudent.value = student
    showDetailModal.value = true
    
    // 載入個人資料
    if (!studentProfiles.value[studentId]) {
      loadStudentProfile(studentId)
    }
    
    // 載入學習統計
    loadStudentLearningStats(studentId)
  }
}

// 新增：關閉學生詳情彈窗
function closeDetailModal() {
  showDetailModal.value = false
  selectedStudent.value = null
  // 清除學習統計
  studentLearningStats.value = {}
  attendanceStats.value = {
    present: 0, absent: 0, late: 0, leave: 0, total: 0, attendanceRate: 0
  }
}

function loadStudentList() {
  console.log('=== 開始載入學生列表 ===')
  
  loading.value = true
  error.value = null

  // 使用 fetchMemberList 並篩選學生
  const params = { role: 'student' }

  fetchMemberList(params)
    .then(data => {
      console.log('學生列表 API 原始回應:', data)
      
      // 修正：處理 API 回應格式 - 只需要基本會員資料
      let studentData = []
      if (Array.isArray(data)) {
        studentData = data
      } else if (data && Array.isArray(data.data)) {
        studentData = data.data
      } else if (data && data.message === '查詢成功' && Array.isArray(data.data)) {
        studentData = data.data
      } else {
        throw new Error('數據格式錯誤：期望陣列格式')
      }
      
      // 修正：只保存基本會員資料，詳細資料通過 fetchMemberProfile 取得
      studentList.value = studentData
      
      console.log('=== 載入完成，共 ' + studentData.length + ' 位學生 ===')
      
      // 載入完學生列表後，批量載入詳細資料
      setTimeout(() => {
        preloadStudentAvatars()
        loadAllStudentProfiles()
      }, 100)
    })
    .catch(err => {
      console.error('=== 載入學生列表失敗 ===', err)
      let errorMessage = '載入學生資料失敗'
      if (err.response?.status === 401) {
        router.push('/login')
        return
      } else if (err.response?.status === 403) {
        errorMessage = '沒有權限查看學生資料'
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

// 搜尋功能 - 新增：重置到第一頁
function performSearch() {
  console.log('執行搜尋:', searchFilters)
  currentPage.value = 1 // 重置到第一頁
  // 由於使用 computed，搜尋結果會自動更新
}

// 清除搜尋 - 新增：重置到第一頁
function clearSearch() {
  searchFilters.name = ''
  searchFilters.grade = ''
  searchFilters.gender = ''
  searchFilters.status = ''
  currentPage.value = 1 // 重置到第一頁
}

// Enter 鍵處理
function handleEnterKey(event) {
  if (event.key === 'Enter') {
    performSearch()
  }
}

// 檢視學生
function viewStudent(studentId) {
  console.log('檢視學生:', studentId)
  router.push(`/profile?id=${studentId}`)
}

// 編輯學生
function editStudent(studentId) {
  console.log('編輯學生:', studentId)
  // TODO: 實作編輯功能
  showToast('編輯功能開發中...', 'info')
}

// 工具函數
function getGradeDisplay(grade) {
  if (!grade) return '-'
  
  const gradeNum = parseInt(grade)
  if (isNaN(gradeNum)) return grade
  
  switch (gradeNum) {
    case 1: return '一年級'
    case 2: return '二年級'
    case 3: return '三年級'
    default: return gradeNum + '年級'
  }
}

function getStatusValue(status) {
  return status === true || status === 'true' || status === 1 || status === '1' || status === 'active'
}

function getVerifiedValue(verified) {
  return verified === true || verified === 'true' || verified === 1 || verified === '1' || verified === 'verified'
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

// Toast 訊息處理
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

// 獲取學生頭像 URL
const getStudentAvatar = (studentId) => {
  // 如果已有快取的頭像 URL，直接返回
  if (studentAvatars.value[studentId] && !avatarErrors.value[studentId]) {
    return studentAvatars.value[studentId]
  }
  
  // 如果發生錯誤，返回預設頭像
if (avatarErrors.value[studentId]) {
  return defaultAvatarImg
}
  
  // 生成動態頭像 URL
  if (studentId) {
    const avatarUrl = `${API_BASE_URL}/api/member/avatar?id=${studentId}&v=${Date.now()}`
    studentAvatars.value[studentId] = avatarUrl
    return avatarUrl
  }
  
  return 'https://i.pravatar.cc/64?img=1'
}

// 頭像載入錯誤處理
const handleAvatarError = (studentId) => {
  console.log(`學生 ${studentId} 頭像載入失敗，使用預設頭像`)
  avatarErrors.value[studentId] = true
  studentAvatars.value[studentId] = defaultAvatarImg
}

// 更新學生頭像
const updateStudentAvatar = (studentId) => {
  if (studentId) {
    // 清除錯誤狀態
    avatarErrors.value[studentId] = false
    // 生成新的頭像 URL（添加時間戳避免快取）
    studentAvatars.value[studentId] = `${API_BASE_URL}/api/member/avatar?id=${studentId}&v=${Date.now()}`
  }
}

// 預載入學生頭像
const preloadStudentAvatars = () => {
  studentList.value.forEach(student => {
    if (student.id && !studentAvatars.value[student.id]) {
      loadingAvatars.value[student.id] = true
      
      // 創建 Image 對象來預載入頭像
      const img = new Image()
      img.onload = () => {
        loadingAvatars.value[student.id] = false
      }
      img.onerror = () => {
        loadingAvatars.value[student.id] = false
        studentAvatars.value[student.id] = defaultAvatarImg
        avatarErrors.value[student.id] = true
      }
      img.src = getStudentAvatar(student.id)
    }
  })
}

// 監聽頭像更新事件
const handleAvatarUpdate = (event) => {
  if (event.detail && event.detail.userId) {
    updateStudentAvatar(event.detail.userId)
  }
}

// 初始化函數
onMounted(() => {
  console.log('=== 頁面載入完成 ===')

  // 改用 JWT 權限檢查
  const token = localStorage.getItem('jwtToken')
  if (!token) {
    showToast('請先登入', 'error')
    setTimeout(() => router.push('/login'), 2000)
    return
  }

  // 檢查 Token 有效性
  try {
    const payload = parseJwt(token)
    if (!payload) {
      // 當成未登入處理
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

    // 檢查權限 - 使用 user.manage 權限
    const permissions = payload.permissions || []
    if (!permissions.includes('user.manage') && 
        !permissions.includes('profile.view') &&  // 學生管理頁面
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

  // 載入學生數據
  setTimeout(() => {
    loadStudentList()
  }, 100)
})

onUnmounted(() => {
  // 移除頭像更新事件監聽器
  window.removeEventListener('avatar-updated', handleAvatarUpdate)
})

// 添加出席統計狀態
const attendanceStats = ref({
  present: 0,     // 出席次數
  absent: 0,      // 缺席次數  
  late: 0,        // 遲到次數
  leave: 0,       // 請假次數
  total: 0,       // 總次數
  attendanceRate: 0  // 出席率
})


</script>

<style scoped>
/* 卡片懸浮效果 */
.student-card {
  transition: all 0.2s ease-in-out;
}

.student-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

/* 統計卡片樣式 */
.stats-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  text-align: center;
}

/* 響應式設計 */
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

/* 狀態標籤樣式 */
.status-badge {
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 500;
}

.status-active {
  background: #dcfce7;
  color: #166534;
}

.status-inactive {
  background: #fef2f2;
  color: #dc2626;
}

.verified-yes {
  background: #dcfce7;
  color: #166534;
}

.verified-no {
  background: #fef3c7;
  color: #d97706;
}

/* 性別顏色 */
.gender-male {
  color: #3b82f6;
  font-weight: 500;
}

.gender-female {
  color: #ec4899;
  font-weight: 500;
}

/* 年級標籤 */
.grade-badge {
  background: #f3f4f6;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}

/* 載入動畫 */
.loading-spinner {
  display: inline-block;
  width: 20px;
  height: 20px;
  border: 3px solid #f3f3f3;
  border-top: 3px solid #3498db;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 空狀態樣式 */
.empty-state {
  text-align: center;
  padding: 40px;
  color: #6b7280;
}

.empty-state-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

/* 頭像樣式 */
.avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: linear-gradient(135deg, #475569 0%, #334155 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: bold;
  font-size: 18px;
}

/* 小型統計卡片樣式 */
.stat-small {
  font-size: 12px;
}

/* 旋轉動畫 */
@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 頭像懸停效果 */
.student-avatar {
  transition: all 0.3s ease;
}

.student-avatar:hover {
  transform: scale(1.05);
  border-color: rgba(255,255,255,0.6) !important;
}
</style>