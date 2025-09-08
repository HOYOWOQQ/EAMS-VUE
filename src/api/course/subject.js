import axios from 'axios'
import { API_BASE_URL } from '@/config/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 請求攔截器
api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('jwtToken')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  error => Promise.reject(error)
)

// 科目相關 API
export function fetchSubjectList() {
    return api.get('/api/course/subject/all')
    .then(res => res.data)
    .catch(error => {
      console.error('獲取科目列表失敗:', error)
      throw error
    })
}

export function createSubject(subjectData) {
  return api.post('/api/course/subject', subjectData)
    .then(res => res.data)
}

// 課程科目關聯 API
export function fetchCourseSubjects(courseId) {
  return api.get(`/api/course-subjects/courses/${courseId}/subjects`)
    .then(res => res.data)
}

export function fetchAvailableSubjects(courseId) {
  return api.get(`/api/course-subjects/courses/${courseId}/available-subjects`)
    .then(res => res.data)
}

export function addSubjectToCourse(courseId, subjectId) {
  return api.post(`/api/course-subjects/courses/${courseId}/subjects/${subjectId}`)
    .then(res => res.data)
}

export function addSubjectsToCourse(courseId, subjectIds) {
  return api.post(`/api/course-subjects/courses/${courseId}/subjects`, subjectIds)
    .then(res => res.data)
}

export function removeSubjectFromCourse(courseId, subjectId) {
  return api.delete(`/api/course-subjects/courses/${courseId}/subjects/${subjectId}`)
    .then(res => res.data)
}
