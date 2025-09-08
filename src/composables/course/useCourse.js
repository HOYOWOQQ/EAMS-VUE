// composables/useCourse.js - 課程數據管理
import { ref, computed, reactive } from 'vue'
import { 
  fetchCourseList, 
  createCourse, 
  updateCourse, 
  deleteCourse,
  
  fetchStudentCourseByCourseId,
  uploadCourseImage,
  deleteCourseImage,
  getCourseImageStatus
} from '@/api/course/course'

import { API_BASE_URL } from '@/config/api'

export function useCourse() {
  const courses = ref([])
  const loading = ref(false)
  const error = ref('')
  
  // === 新增：註冊人數相關狀態 ===
  const registrationCounts = reactive({}) // 存儲 { courseId: count }
  const loadingRegistrations = ref(false)

   const courseImages = reactive({}) // 存儲 { courseId: imageUrl }
  const imageLoading = ref(false)

  // 計算屬性
  const activeCourses = computed(() => 
    courses.value.filter(course => course.status === 'active')
  )
  
  const draftCourses = computed(() => 
    courses.value.filter(course => course.status === 'draft')
  )
  
  const averageFee = computed(() => {
    if (!Array.isArray(courses.value) || courses.value.length === 0) return 0
    return courses.value.reduce((sum, course) => sum + (course.fee || 0), 0) / courses.value.length
  })

  // === 新增：註冊人數相關方法 ===
  
  // 從 API 回應中提取人數
  const extractCountFromApiResponse = (response) => {
    if (typeof response === 'number') return response
    if (response && typeof response.count === 'number') return response.count
    if (response && typeof response.studentCount === 'number') return response.studentCount
    if (response && typeof response.total === 'number') return response.total
    if (response && response.data && typeof response.data === 'number') return response.data
    return 0
  }

  // 獲取所有課程的註冊人數
  const fetchAllRegistrationCounts = async () => {
    if (!Array.isArray(courses.value) || courses.value.length === 0) return
    
    loadingRegistrations.value = true
    try {
      const courseIds = courses.value.map(course => course.id)
      
      // 並行獲取所有課程的註冊人數
      const promises = courseIds.map(async (id) => {
        try {
          const result = await fetchStudentCourseByCourseId(id)
          return { id, count: extractCountFromApiResponse(result) }
        } catch (err) {
          console.error(`獲取課程 ${id} 註冊人數失敗:`, err)
          return { id, count: 0 }
        }
      })
      
      const results = await Promise.all(promises)
      
      // 更新 registrationCounts
      results.forEach(({ id, count }) => {
        registrationCounts[id] = count
      })
      
    } catch (err) {
      console.error('獲取註冊人數失敗:', err)
      // 設置預設值
      courses.value.forEach(course => {
        registrationCounts[course.id] = 0
      })
    } finally {
      loadingRegistrations.value = false
    }
  }

  // 獲取單個課程的註冊人數
  const fetchSingleRegistrationCount = async (courseId) => {
    try {
      const result = await fetchStudentCourseByCourseId(courseId)
      const count = extractCountFromApiResponse(result)
      registrationCounts[courseId] = count
      return count
    } catch (err) {
      console.error(`獲取課程 ${courseId} 註冊人數失敗:`, err)
      registrationCounts[courseId] = 0
      return 0
    }
  }

  // 獲取指定課程的註冊人數（供模板使用）
  const getRegistrationCount = (courseId) => {
    return registrationCounts[courseId] ?? '-'
  }

  // 獲取課程列表 - 修正資料格式處理 + 獲取註冊人數
  const fetchCourses = async () => {
    loading.value = true
    error.value = ''
    try {
      const response = await fetchCourseList()
      console.log('API 回應:', response)
      
      // 根據您的資料格式處理
      if (response && response.message === '查詢成功' && response.data) {
        courses.value = Array.isArray(response.data) ? response.data : []
      } else if (Array.isArray(response)) {
        courses.value = response
      } else {
        courses.value = []
      }
      
      // 課程資料載入完成後，獲取註冊人數
     await Promise.all([
        fetchAllRegistrationCounts(),
        loadAllCourseImages() // 新增這行
      ])
      
    } catch (err) {
      error.value = '載入課程資料失敗'
      console.error('Error fetching courses:', err)
      courses.value = []
    } finally {
      loading.value = false
    }
  }

  // 新增課程 + 獲取註冊人數
  const addCourse = async (courseData) => {
    try {
      const response = await createCourse(courseData)
      await fetchCourses() // 重新載入（會自動獲取註冊人數）
      return { success: true, message: '課程新增成功' }
    } catch (err) {
      console.error('Error creating course:', err)
      return { success: false, message: '課程新增失敗' }
    }
  }

  // 更新課程 + 更新註冊人數
  const editCourse = async (id, courseData) => {
    try {
      await updateCourse(id, courseData)
      await fetchCourses() // 重新載入（會自動獲取註冊人數）
      return { success: true, message: '課程更新成功' }
    } catch (err) {
      console.error('Error updating course:', err)
      return { success: false, message: '課程更新失敗' }
    }
  }

  // 刪除課程 + 清除註冊人數
  const removeCourse = async (id) => {
    try {
      await deleteCourse(id)
      
      // 從註冊人數中移除
      delete registrationCounts[id]
      
      await fetchCourses() // 重新載入
      return { success: true, message: '課程刪除成功' }
    } catch (err) {
      console.error('Error deleting course:', err)
      return { success: false, message: '課程刪除失敗' }
    }
  }

   
  
  const checkCourseImage = async (courseId) => {
    if (!courseId) return null
    
    try {
      const response = await getCourseImageStatus(courseId)
      if (response.hasImage) {
        const imageUrl = `${response.imageUrl}&t=${Date.now()}`
        courseImages[courseId] = imageUrl
        return imageUrl
      } else {
        courseImages[courseId] = null
        return null
      }
    } catch (error) {
      console.error('檢查課程圖片失敗:', error)
      courseImages[courseId] = null
      return null
    }
  }

  // 上傳課程圖片
  const uploadImage = async (courseId, imageFile) => {
    if (!courseId || !imageFile) {
      return { success: false, message: '缺少必要參數' }
    }

    // 驗證檔案
    if (imageFile.size > 5 * 1024 * 1024) {
      return { success: false, message: '檔案大小不可超過 5MB' }
    }

    if (!imageFile.type.startsWith('image/')) {
      return { success: false, message: '請選擇圖片檔案' }
    }

    imageLoading.value = true

    try {
      const response = await uploadCourseImage(courseId, imageFile)
      
      if (response.success) {
        // 更新本地圖片 URL
        courseImages[courseId] = `${response.data.imageUrl}&t=${Date.now()}`
        return { success: true, message: response.message }
      } else {
        return { success: false, message: response.message }
      }
    } catch (error) {
      console.error('上傳圖片失敗:', error)
      return { 
        success: false, 
        message: '圖片上傳失敗: ' + (error.response?.data?.message || error.message) 
      }
    } finally {
      imageLoading.value = false
    }
  }

  // 刪除課程圖片
  const removeImage = async (courseId) => {
    if (!courseId) {
      return { success: false, message: '缺少課程ID' }
    }

    imageLoading.value = true

    try {
      const response = await deleteCourseImage(courseId)
      
      if (response.success) {
        // 清除本地圖片 URL
        courseImages[courseId] = null
        return { success: true, message: response.message }
      } else {
        return { success: false, message: response.message }
      }
    } catch (error) {
      console.error('刪除圖片失敗:', error)
      return { 
        success: false, 
        message: '刪除圖片失敗: ' + (error.response?.data?.message || error.message) 
      }
    } finally {
      imageLoading.value = false
    }
  }

  // 獲取課程圖片 URL
 const getCourseImage = (courseId) => {
  const url = courseImages[courseId]
  if (!url) return null
  // 若已經是完整網址就直接回傳
  if (url.startsWith('http')) return url
  return API_BASE_URL + url
}

  // 載入所有課程圖片
  const loadAllCourseImages = async () => {
    if (!Array.isArray(courses.value) || courses.value.length === 0) return

    try {
      const imagePromises = courses.value.map(async (course) => {
        try {
          await checkCourseImage(course.id)
        } catch (error) {
          console.error(`載入課程 ${course.id} 圖片失敗:`, error)
        }
      })
      
      await Promise.all(imagePromises)
    } catch (error) {
      console.error('載入課程圖片失敗:', error)
    }
  }
  
  // === 新增：統一的資料重新整理方法 ===
  const refreshAllData = async () => {
    await fetchCourses() // 這會自動調用 fetchAllRegistrationCounts
  }

  return {
    // 原有狀態
    courses,
    loading,
    error,
    
    // 原有計算屬性
    activeCourses,
    draftCourses,
    averageFee,
    
    // 原有方法
    fetchCourses,
    addCourse,
    editCourse,
    removeCourse,

    
    
    // === 新增：註冊人數相關 ===
    registrationCounts,
    loadingRegistrations,
    fetchAllRegistrationCounts,
    fetchSingleRegistrationCount,
    getRegistrationCount,
    refreshAllData,

    courseImages,
    imageLoading,
    checkCourseImage,
    uploadImage,
    removeImage,
    getCourseImage,
    loadAllCourseImages
  }
}

// 課程相關常數和工具函數（保持原樣）
export const courseTypes = [
  { value: '先修課程', label: '先修課程' },
  { value: '普通課程', label: '普通課程' },
]

export const statusOptions = [
  { value: 'active', label: '啟用' },
  { value: 'inactive', label: '停用' },
  { value: 'finished', label: '已結束' },
  { value: 'archived', label: '已封存' },
  { value: 'draft', label: '草稿' }
]

export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('zh-TW', {
    style: 'currency',
    currency: 'TWD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount || 0)
}

export const formatDate = (dateString) => {
  if (!dateString) return '未設定'
  try {
    const date = new Date(dateString)
    return date.toLocaleDateString('zh-TW', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })
  } catch (error) {
    return '日期格式錯誤'
  }
}

export const getTypeLabel = (type) => {
  const typeObj = courseTypes.find(t => t.value === type)
  return typeObj ? typeObj.label : type
}

export const getStatusLabel = (status) => {
  const statusObj = statusOptions.find(s => s.value === status)
  return statusObj ? statusObj.label : status
}

export const getStatusClass = (status) => {
  return `status-${status}`
}