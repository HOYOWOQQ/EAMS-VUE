import axios from 'axios'
import { API_BASE_URL } from '@/config/api'



// 配置 axios 基礎設定
const api = axios.create({
  baseURL: API_BASE_URL, // 您的後端 API 基礎 URL
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
  
})

// ✅ 修改請求攔截器 - 最小改動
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

export function fetchCourseList() {
  return api.get('/api/course/all')
    .then(res => res.data)
    .catch(error => {
      console.error('獲取課程列表失敗:', error)
      throw error
    })
}

// 其他課程相關 API
export function fetchCourseById(id) {
  return api.get(`/api/course/byId/${id}`)
    .then(res => res.data)
}

export function createCourse(courseData) {
  return api.post('/api/course/add', courseData)
    .then(res => res.data)
}

export function updateCourse(courseData) {
  return api.put(`/api/course/update`, courseData)
    .then(res => res.data)
}

export function deleteCourse(id) {
  return api.delete(`/api/course/delete/${id}`)
    .then(res => res.data)
}

export function fetchStudentCourseByCourseId(id) {
  return api.get(`/api/course/enroll/studentCountByCourse/${id}`)
    .then(res => res.data)
}

export function uploadCourseImage(courseId, imageFile) {
  const formData = new FormData()
  formData.append('image', imageFile)
  formData.append('courseId', courseId)
  
  return api.post('/api/course/image/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  }).then(res => res.data)
}

export function deleteCourseImage(courseId) {
  return api.delete(`/api/course/image/delete?courseId=${courseId}`)
    .then(res => res.data)
}

export function getCourseImageStatus(courseId) {
  return api.get(`/api/course/image/status?courseId=${courseId}`)
    .then(res => res.data)
}