  import axios from 'axios'

  // 配置 axios 基礎設定
  const api = axios.create({
    baseURL: 'http://localhost:8080/EAMS', // 您的後端 API 基礎 URL
    timeout: 10000,
    headers: {
      'Content-Type': 'application/json'
    }
  })

  // 學生查詢自己的出缺勤
  export const getAttendanceRecordsByStudent = (params) => {
    return api.get('/api/attendance/studentsearch', { params, withCredentials: true })
  }

  // 查詢學生報名的課程（for 下拉選單）
  export const getCoursesByStudent = () => {
  return api.get('/api/course/ByStudentId', { withCredentials: true })
}