import axios from 'axios'
import { API_BASE_URL } from '@/config/api'



// 配置 axios 基礎設定
const api = axios.create({
  baseURL: API_BASE_URL, // 您的後端 API 基礎 URL
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
  // withCredentials: true, // ❌ 移除這行
})

// ✅ 修改請求攔截器 - 加入 JWT Token
api.interceptors.request.use(
  config => {
    console.log('發送 API 請求:', `${API_BASE_URL}${config.url}`)
    
    // ✅ 只加這三行
    const token = localStorage.getItem('jwtToken')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    
    return config
  },
  error => {
    console.error('請求錯誤:', error)
    return Promise.reject(error)
  }
)

// 添加響應攔截器（可選）
api.interceptors.response.use(
  response => {
    console.log('API 響應:', response.data)
    return response
  },
  error => {
    console.error('響應錯誤:', error)
    return Promise.reject(error)
  }
)
export function fetchSubjects() {
  return api.get('/api/course/subject/all')
    .then(res => res.data)
    .catch(error => {
      console.error('獲取科目列表失敗:', error)
      throw error
    })
}

export function fetchClassroom() {
  return api.get('/api/course/classroom/getAll')
    .then(res => res.data)
    .catch(error => {
      console.error('獲取教室列表失敗:', error)
      throw error
    })
}

// ===== 統計數據相關 API =====
export function fetchStatistics(dateParams) {
  return api.get('/api/schedule/statistics', {
    params: {
      startdate: dateParams.startDate,
      enddate: dateParams.endDate
    }
  })
    .then(res => res.data)
    .catch(error => {
      console.error('獲取統計數據失敗:', error)
      throw error
    })
}

// ===== 課程表相關 API =====
export function fetchScheduleData(dateParams) {
  return api.get('/api/schedule/week', {
    params: {
      startdate: dateParams.startDate,  // 對應後端的 startdate
      enddate: dateParams.endDate,
      userId: (dateParams.userId ? dateParams.userId : {}), // 根據用戶角色篩選
      roomId :(dateParams.roomId ?  dateParams.roomId  : {}),
      courseId:(dateParams.courseId ? dateParams.courseId  : {})       // 對應後端的 enddate
    }
  })
    .then(res => res.data)
    .catch(error => {
      console.error('獲取課程表失敗:', error)
      throw error
    })
}

export function createScheduleCourse(scheduleData) {
  return api.post('/api/schedule/add', scheduleData)
    .then(res => res.data)
    .catch(error => {
      console.error('新增排課失敗:', error)
      throw error
    })
}

export function updateScheduleCourse(id, scheduleData) {
  return api.put(`/api/schedule/update/${id}`, scheduleData)
    .then(res => res.data)
    .catch(error => {
      console.error('更新排課失敗:', error)
      throw error
    })
}

export function deleteScheduleCourse(id) {
  return api.delete(`/api/schedule/delete/${id}`)
    .then(res => res.data)
    .catch(error => {
      console.error('刪除排課失敗:', error)
      throw error
    })
}

// ===== 教師相關 API =====
export function fetchTeacherList() {
  return api.get('/api/member/teacher/all')
    .then(res => res.data)
    .catch(error => {
      console.error('獲取教師列表失敗:', error)
      throw error
    })
}

export function fetchTeachersBySubject(subjectId) {
  return api.get(`/api/schedule/teacherBySubject/${subjectId}`)
    .then(res => res.data)
    .catch(error => {
      console.error('獲取指定科目的教師列表失敗:', error)
      throw error
    })
}

export function fetchSubjectsByCourse(courseId) {
  return api.get(`/api/schedule/subjectByCourse/${courseId}`)
    .then(res => res.data)
    .catch(error => {
      console.error('獲取指定課程的科目列表失敗:', error)
      throw error
    })
} 

// ===== 衝突檢查 API =====
export function checkScheduleConflicts(scheduleData) {
  return api.post('/api/schedule/check-conflicts', scheduleData)
    .then(res => res.data)
    .catch(error => {
      console.error('檢查排課衝突失敗:', error)
      throw error
    })
}

// ===== 匯出相關 API =====
export function exportScheduleData(format = 'csv', week = 'current') {
  return api.get(`/api/schedule/export`, {
    params: { format, week },
    responseType: format === 'csv' ? 'blob' : 'json'
  })
    .then(res => res.data)
    .catch(error => {
      console.error('匯出課程表失敗:', error)
      throw error
    })
}

// ===== 課程相關 API =====
export function fetchCourseList() {
  return api.get('/api/course/all')
    .then(res => res.data)
    .catch(error => {
      console.error('獲取課程列表失敗:', error)
      throw error
    })
}

export function fetchCourseById(id) {
  return api.get(`/api/course/byId/${id}`)
    .then(res => res.data)
    .catch(error => {
      console.error('獲取課程詳情失敗:', error)
      throw error
    })
}