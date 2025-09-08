import { ref, computed } from 'vue'
import { 
  fetchSubjectList,
  createSubject,
  fetchCourseSubjects,
  fetchAvailableSubjects,
  addSubjectToCourse,
  addSubjectsToCourse,
  removeSubjectFromCourse
} from '@/api/course/subject'

export function useSubject() {
  const subjects = ref([])
  const courseSubjects = ref([])
  const availableSubjects = ref([])
  const loading = ref(false)
  const error = ref('')

  // 獲取所有科目
  const fetchSubjects = async () => {
    loading.value = true
    try {
      const response = await fetchSubjectList()
      
      // 處理不同的回應格式
      if (response && response.data) {
        subjects.value = Array.isArray(response.data) ? response.data : []
      } else if (Array.isArray(response)) {
        subjects.value = response
      } else {
        subjects.value = []
      }
      
      return { success: true, data: subjects.value }
    } catch (err) {
      error.value = '載入科目資料失敗'
      console.error('Error fetching subjects:', err)
      return { success: false, message: error.value }
    } finally {
      loading.value = false
    }
  }

  // 新增科目
  const addSubject = async (subjectData) => {
    try {
      const response = await createSubject(subjectData)
      await fetchSubjects() // 重新載入科目列表
      return { success: true, message: '科目新增成功', data: response }
    } catch (err) {
      console.error('Error creating subject:', err)
      return { success: false, message: '科目新增失敗' }
    }
  }

  // 獲取課程的科目
  const fetchCourseSubjectList = async (courseId) => {
    if (!courseId) {
      courseSubjects.value = []
      return { success: true, data: [] }
    }
    
    try {
      const response = await fetchCourseSubjects(courseId)
      
      if (response && response.success && response.data) {
        courseSubjects.value = Array.isArray(response.data) ? response.data : []
      } else if (Array.isArray(response)) {
        courseSubjects.value = response
      } else {
        courseSubjects.value = []
      }
      
      return { success: true, data: courseSubjects.value }
    } catch (err) {
      console.error('Error fetching course subjects:', err)
      courseSubjects.value = []
      return { success: false, message: '載入課程科目失敗' }
    }
  }

  // 獲取可用的科目（未加入課程的）
  const fetchAvailableSubjectList = async (courseId) => {
    if (!courseId) {
      await fetchSubjects()
      availableSubjects.value = subjects.value
      return { success: true, data: availableSubjects.value }
    }
    
    try {
      const response = await fetchAvailableSubjects(courseId)
      
      if (response && response.success && response.data) {
        availableSubjects.value = Array.isArray(response.data) ? response.data : []
      } else if (Array.isArray(response)) {
        availableSubjects.value = response
      } else {
        availableSubjects.value = []
      }
      
      return { success: true, data: availableSubjects.value }
    } catch (err) {
      console.error('Error fetching available subjects:', err)
      availableSubjects.value = []
      return { success: false, message: '載入可用科目失敗' }
    }
  }

  // 新增科目到課程
  const addSubjectToCurrentCourse = async (courseId, subjectId) => {
    try {
      const response = await addSubjectToCourse(courseId, subjectId)
      
      // 重新載入相關資料
      await Promise.all([
        fetchCourseSubjectList(courseId),
        fetchAvailableSubjectList(courseId)
      ])
      
      return { success: true, message: response.message || '科目已加入課程' }
    } catch (err) {
      console.error('Error adding subject to course:', err)
      return { success: false, message: '新增科目到課程失敗' }
    }
  }

  // 批量新增科目到課程
  const addSubjectsToCurrentCourse = async (courseId, subjectIds) => {
    try {
      const response = await addSubjectsToCourse(courseId, subjectIds)
      
      // 重新載入相關資料
      await Promise.all([
        fetchCourseSubjectList(courseId),
        fetchAvailableSubjectList(courseId)
      ])
      
      return { 
        success: true, 
        message: response.message || `成功新增 ${subjectIds.length} 個科目到課程`,
        addedCount: response.addedCount || subjectIds.length
      }
    } catch (err) {
      console.error('Error adding subjects to course:', err)
      return { success: false, message: '批量新增科目失敗' }
    }
  }

  // 從課程移除科目
  const removeSubjectFromCurrentCourse = async (courseId, subjectId) => {
    try {
      const response = await removeSubjectFromCourse(courseId, subjectId)
      
      // 重新載入相關資料
      await Promise.all([
        fetchCourseSubjectList(courseId),
        fetchAvailableSubjectList(courseId)
      ])
      
      return { success: true, message: response.message || '科目已從課程移除' }
    } catch (err) {
      console.error('Error removing subject from course:', err)
      return { success: false, message: '移除科目失敗' }
    }
  }

  // 重新載入課程科目相關資料
  const refreshCourseSubjects = async (courseId) => {
    if (!courseId) return
    
    await Promise.all([
      fetchCourseSubjectList(courseId),
      fetchAvailableSubjectList(courseId)
    ])
  }

  return {
    // 狀態
    subjects,
    courseSubjects,
    availableSubjects,
    loading,
    error,

    // 方法
    fetchSubjects,
    addSubject,
    fetchCourseSubjectList,
    fetchAvailableSubjectList,
    addSubjectToCurrentCourse,
    addSubjectsToCurrentCourse,
    removeSubjectFromCurrentCourse,
    refreshCourseSubjects
  }
}