// composables/useSchedule.js - 排課數據管理
import { ref, computed, reactive, watch } from 'vue'
import { 
  fetchClassroom,
  fetchStatistics,
  fetchScheduleData,
  createScheduleCourse,
  updateScheduleCourse,
  deleteScheduleCourse,
  fetchTeacherList,
  exportScheduleData,
  fetchSubjects,
  fetchCourseList,
  fetchTeachersBySubject,
  fetchSubjectsByCourse
} from '@/api/course/schedule'



export function useSchedule() {
  // ===== 基礎狀態 =====
  const loading = ref(false)
  const error = ref('')
  const showForm = ref(false)
  
  // ===== 數據狀態 =====
  const statistics = ref({
    totalCourses: 0,
    activeTeachers: 0,
    roomUsageRate: 0
  })
  
  const scheduleData = ref({})
  const rooms = ref([])
  const teachers = ref([])
  const courses = ref([])
  const subjects = ref([])
  const filteredSubjects = ref([])
  const filteredTeachers = ref([])
  const subjectsLoading = ref(false)
  const teachersLoading = ref(false)


  // 計算當前週的開始和結束日期 - 移到前面
  const calculateWeekRange = (date = new Date()) => {
    console.log('🔍 calculateWeekRange 輸入參數:', {
      inputDate: date,
      inputType: typeof date,
      isDate: date instanceof Date,
      inputDateString: date.toString()
    })

    const startOfWeek = new Date(date)
    const day = startOfWeek.getDay()
    
    console.log('📅 計算週一偏移:', {
      originalDate: startOfWeek.toString(),
      dayOfWeek: day,
      dayName: ['週日', '週一', '週二', '週三', '週四', '週五', '週六'][day]
    })
    
    // 計算到週一的偏移量 (週日為0，週一為1)
    const diff = day === 0 ? -6 : 1 - day
    
    console.log('📊 偏移量計算:', {
      day: day,
      diff: diff,
      calculation: day === 0 ? '-6 (週日往前6天到週一)' : `1 - ${day} = ${diff}`
    })
    
    startOfWeek.setDate(startOfWeek.getDate() + diff)
    startOfWeek.setHours(0, 0, 0, 0)
    
    const endOfWeek = new Date(startOfWeek)
    endOfWeek.setDate(startOfWeek.getDate() + 6)
    endOfWeek.setHours(23, 59, 59, 999)
    
    const result = { startOfWeek, endOfWeek }
    
    console.log('✅ calculateWeekRange 回傳結果:', {
      startOfWeek: startOfWeek.toString(),
      endOfWeek: endOfWeek.toString(),
      formattedStart: startOfWeek.toISOString().split('T')[0],
      formattedEnd: endOfWeek.toISOString().split('T')[0],
      weekDays: {
        monday: startOfWeek.toString(),
        sunday: endOfWeek.toString()
      }
    })
    
    return result
  }

  // 格式化日期為 YYYY-MM-DD - 移到前面
  const formatDateForAPI = (date) => {
    if (!date || !(date instanceof Date)) {
      return new Date().toISOString().split('T')[0]
    }
    return date.toISOString().split('T')[0]
  }

  // ⭐ 修正：使用計算好的日期來初始化 ref
  const { startOfWeek: initialStart, endOfWeek: initialEnd } = calculateWeekRange()
  const currentWeekStart = ref(initialStart)
  const currentWeekEnd = ref(initialEnd)

  console.log('🎯 初始日期狀態設置:', {
    initialStart: initialStart.toString(),
    initialEnd: initialEnd.toString(),
    currentWeekStart: currentWeekStart.value?.toString(),
    currentWeekEnd: currentWeekEnd.value?.toString()
  })

   // ===== 表單狀態 =====
  const newCourse = reactive({
    courseId: '',    // 課程ID
    subject: '',     // 科目
    teacher: '',     // 授課教師
    room: '',        // 教室
    dayOfWeek: '',   // 星期幾
    timeSlot: ''   // 上課時間

  })
  
  // ===== 常數 =====
  const daysOfWeek = ['週一', '週二', '週三', '週四', '週五', '週六', '週日']
  const timeSlots = ['18:00-19:00', '19:00-20:00', '20:00-21:00', '21:00-22:00']

  // 修正初始化方法 - 現在不需要重新設置日期
  const initializeCurrentWeek = () => {
    console.log('🚀 initializeCurrentWeek 開始執行')
    console.log('當前日期狀態已經正確初始化:', {
      currentWeekStart: currentWeekStart.value?.toString(),
      currentWeekEnd: currentWeekEnd.value?.toString()
    })
    
    // 不需要重新計算，因為已經在 ref 初始化時計算過了
    // const { startOfWeek, endOfWeek } = calculateWeekRange()
    // currentWeekStart.value = startOfWeek
    // currentWeekEnd.value = endOfWeek
  }

  // 移除立即執行的初始化，因為已經在 ref 初始化時完成
  // initializeCurrentWeek()

  // ===== 計算屬性 =====
  const activeCourses = computed(() => 
    scheduleData.value ? Object.values(scheduleData.value).flat().filter(Boolean) : []
  )
  
  const totalScheduledHours = computed(() => {
    return activeCourses.value.length
  })
  
  const uniqueTeachers = computed(() => {
    const teacherSet = new Set()
    activeCourses.value.forEach(course => {
      if (course.teacher) teacherSet.add(course.teacher)
    })
    return teacherSet.size
  })
  
  const roomUtilization = computed(() => {
    const totalSlots = daysOfWeek.length * timeSlots.length
    const occupiedSlots = activeCourses.value.length
    return totalSlots > 0 ? Math.round((occupiedSlots / totalSlots) * 100) : 0
  })

  // 獲取當前週日期範圍的顯示文字
 // 確保這個計算屬性在 return 之前已經定義
const getCurrentWeekDateRange = computed(() => {
  console.log('🔍 getCurrentWeekDateRange 計算中:', {
    currentWeekStart: currentWeekStart.value,
    currentWeekEnd: currentWeekEnd.value
  })
  
  if (!currentWeekStart.value || !currentWeekEnd.value) {
    console.log('⚠️ 日期為空，返回空字串')
    return ''
  }
  
   const startDate = new Date(currentWeekStart.value)
  startDate.setDate(startDate.getDate() + 1)
  const start = formatDateForAPI(startDate)
  const end = formatDateForAPI(currentWeekEnd.value)
  const result = `${start} ~ ${end}`
  
  console.log('✅ getCurrentWeekDateRange 結果:', result)
  return result
})

  // ===== 數據處理方法 =====
  
  // 從 API 回應中提取數據
  const extractDataFromApiResponse = (response) => {
    if (response && response.message === '查詢成功' && response.data) {
      return Array.isArray(response.data) ? response.data : response.data
    }
    if (Array.isArray(response)) {
      return response
    }
    return response || []
  }

  

  // ===== API 調用方法 =====
  
  // 獲取統計數據
  const fetchStatisticsData = async () => {
    try {
      // 確保日期已初始化
      if (!currentWeekStart.value || !currentWeekEnd.value) {
        initializeCurrentWeek()
      }

      // 準備日期參數 - 傳入當前週的日期範圍
      const dateParams = {
        startDate: formatDateForAPI(currentWeekStart.value),
        endDate: formatDateForAPI(currentWeekEnd.value)
      }
      
      console.log('獲取統計數據，日期範圍:', dateParams)
      
      const response = await fetchStatistics(dateParams)
      const data = extractDataFromApiResponse(response)
      
      if (data && typeof data === 'object') {
        statistics.value = {
          totalCourses: data.totalCourses ,
          activeTeachers: data.activeTeachers ,
          roomUsageRate: data.roomUsageRate 
        }
      } 
    } catch (err) {
      console.error('獲取統計數據失敗:', err)
      // 使用本地計算的數據作為後備（基於當前週）
      
    }
  }
  //課表選擇器
  const filterParams = reactive({
       // 預設為 'my'，顯示當前使用者課表
  roomId: null,       // 教室ID篩選
  courseId: null,     // 課程ID篩選
})
  
const currentUser = ref(null)

// 從 localStorage 獲取用戶資訊
const fetchCurrentUser = () => {
  try {
    console.log('🔍 開始從 localStorage 獲取用戶資訊')
    
    // ⭐ 從 localStorage 獲取 JWT 相關資訊
    const jwtToken = localStorage.getItem('jwtToken')
    const userInfoString = localStorage.getItem('userInfo')
    
    console.log('💾 從 localStorage 讀取到:', {
      hasToken: !!jwtToken,
      userInfoString: userInfoString
    })
    
    if (!jwtToken || !userInfoString) {
      console.warn('⚠️ localStorage 中缺少必要的用戶資訊')
      currentUser.value = null
      return
    }
    
    // ⭐ 解析 userInfo JSON 字串
    const userInfo = JSON.parse(userInfoString)
    console.log('📊 解析後的 userInfo:', userInfo)
    
    // ⭐ 設置用戶資訊 (根據您的圖片格式)
    currentUser.value = {
      id: userInfo.id,           // 從 tokenData.userId 獲取
      name: userInfo.name,           // 從 tokenData.name 獲取
      role: userInfo.role,           // 從 tokenData.role 獲取
      email: userInfo.email,         // 額外的 email 資訊
    }
    
    console.log('👤 設置的用戶資訊:', currentUser.value)
    
  } catch (error) {
    console.error('❌ 讀取 localStorage 用戶資訊失敗:', error)
    
    // 設置為 null 表示沒有登入
    currentUser.value = null
  }
}
  

  // 獲取課程表數據
const fetchSchedule = async () => {
  loading.value = true
  error.value = ''
  
  try {
    // 確保日期已初始化
    if (!currentWeekStart.value || !currentWeekEnd.value) {
      initializeCurrentWeek()
    }

    // 準備日期參數
    const dateParams = {
      startDate: formatDateForAPI(currentWeekStart.value),
      endDate: formatDateForAPI(currentWeekEnd.value),
      
    }
   
   
    // 額外篩選條件
    if (filterParams.roomId) {
      dateParams.roomId = filterParams.roomId
    }
    
    if (filterParams.courseId) {
      dateParams.courseId = filterParams.courseId
    }
      
    console.log('獲取課程表，查詢範圍:', dateParams)
    
    const response = await fetchScheduleData(dateParams)
    const data = extractDataFromApiResponse(response)
    console.log('獲取課程表數據:', data)
    
    if (Array.isArray(data) && data.length > 0) {
      scheduleData.value = data
      console.log('✅ 課程表資料設置成功:', scheduleData.value)
    } else {
      scheduleData.value = []
    }
    
    await fetchStatisticsData()
    
  } catch (err) {
    error.value = '載入課程表失敗'
    console.error('Error fetching schedule:', err)
    await fetchStatisticsData()
  } finally {
    loading.value = false
  }
}

   //課程選擇器
   const setCourseFilter = async (courseId) => {
  filterParams.courseId = courseId || null
  await fetchSchedule()
}

const setClassroomFilter = async (classroomId) => {
  filterParams.roomId = classroomId || null
  await fetchSchedule()
}

// 清除額外篩選，但保持顯示我的課表
const clearFilters = async () => {
  filterParams.roomId = null
  filterParams.courseId = null
  await fetchSchedule()
}

const hasActiveFilters = computed(() => {
  return filterParams.roomId || filterParams.courseId
})

const getUserRoleText = computed(() => {
  if (!currentUser.value) return ''
  
  switch (currentUser.value.role) {
    case 'STUDENT':
      return '我的課表'
    case 'TEACHER':
      return '我的授課'
    default:
      return ''
  }
})

// 獲取當前用戶角色圖標
const getUserRoleIcon = computed(() => {
  if (!currentUser.value) return '📋'
  
  switch (currentUser.value.role) {
    case 'STUDENT':
      return '👨‍🎓' 
    case 'TEACHER':
      return '👨‍🏫'
    default:
      return '📋'
  }
})

   //課程列表
    const fetchCourses = async () => {
    try {
      const response = await fetchCourseList()
      const data = extractDataFromApiResponse(response)
      courses.value = Array.isArray(data) ? data : []
     
    } catch (err) {
      console.error('獲取課程列表失敗:', err)
    }
  }

  //科目列表
    const fetchSubjectList = async () => {
    try {
      const response = await fetchSubjects()
      const data = extractDataFromApiResponse(response)
      subjects.value = Array.isArray(data) ? data : []
      
    } catch (err) {
      console.error('獲取科目列表失敗:', err)
    }
  }
  
  // 獲取教室列表
  const fetchRooms = async () => {
    try {
      const response = await fetchClassroom()
      const data = extractDataFromApiResponse(response)
      rooms.value = Array.isArray(data) ? data : []
    } catch (err) {
      console.error('獲取教室列表失敗:', err)

    }
  }
  
  // 獲取教師列表
  const fetchTeachers = async () => {
    try {
      const response = await fetchTeacherList()
      const data = extractDataFromApiResponse(response)
      teachers.value = Array.isArray(data) ? data : []
    } catch (err) {
      console.error('獲取教師列表失敗:', err)
    }
  }

  // ===== 週期導航方法 =====
  
  // 上一週
  const goToPreviousWeek = async () => {
    const newStart = new Date(currentWeekStart.value)
    newStart.setDate(newStart.getDate() - 7)
    const { startOfWeek, endOfWeek } = calculateWeekRange(newStart)
    currentWeekStart.value = startOfWeek
    currentWeekEnd.value = endOfWeek
    
    console.log('切換到上一週:', getCurrentWeekDateRange.value)
    await fetchSchedule()
  }

  // 下一週
  const goToNextWeek = async () => {
    const newStart = new Date(currentWeekStart.value)
    newStart.setDate(newStart.getDate() + 7)
    const { startOfWeek, endOfWeek } = calculateWeekRange(newStart)
    currentWeekStart.value = startOfWeek
    currentWeekEnd.value = endOfWeek
    
    console.log('切換到下一週:', getCurrentWeekDateRange.value)
    await fetchSchedule()
  }

  // 跳轉到今天所在的週
  const goToCurrentWeek = async () => {
    const { startOfWeek, endOfWeek } = calculateWeekRange(new Date())
    currentWeekStart.value = startOfWeek
    currentWeekEnd.value = endOfWeek
    
    console.log('跳轉到當前週:', getCurrentWeekDateRange.value)
    await fetchSchedule()
  }

  // ===== 課程管理方法 =====

  const fetchSubjectsByCourseApi = async (courseId) => {
    if (!courseId) {
      filteredSubjects.value = []
      return
    }
    
    try {
      subjectsLoading.value = true
      console.log('正在獲取課程相關科目:', courseId)
      
      // ⭐ 修正：正確調用導入的 API 函數
      const response = await fetchSubjectsByCourse(courseId)
      const data = extractDataFromApiResponse(response)
      
      filteredSubjects.value = Array.isArray(data) ? data : []
      console.log('獲取到的科目:', filteredSubjects.value)
      
    } catch (error) {
      console.error('獲取科目 API 錯誤:', error)
      filteredSubjects.value = []
    } finally {
      subjectsLoading.value = false
    }
  }

  // ⭐ 修正：根據科目獲取老師
 const fetchTeachersBySubjectApi = async (subjectId) => {
  if (!subjectId) {
    filteredTeachers.value = []
    return
  }
  
  try {
    teachersLoading.value = true
    console.log('正在獲取科目相關老師，科目ID:', subjectId)
    
    // ⭐ 修正：傳遞科目 ID 而不是 name
    const response = await fetchTeachersBySubject(subjectId)
    const data = extractDataFromApiResponse(response)
    
    filteredTeachers.value = Array.isArray(data) ? data : []
    console.log('獲取到的老師:', filteredTeachers.value)
    
  } catch (error) {
    console.error('獲取老師 API 錯誤:', error)
    filteredTeachers.value = []
  } finally {
    teachersLoading.value = false
  }
}


// ===== 新增：監聽選擇變化，調用 API =====

// 當課程改變時，獲取相關科目並清空後續選擇
 watch(() => newCourse.courseId, async (newCourseId, oldCourseId) => {
  console.log('課程選擇變化:', { newCourseId, oldCourseId })
  
  if (newCourseId !== oldCourseId) {
    // 清空後續選擇
    newCourse.subject = ''
    newCourse.teacher = ''
    filteredTeachers.value = []
    
    // 獲取新的科目列表
    if (newCourseId) {
      // 找到對應的課程 ID
      const selectedCourse = courses.value.find(course => course.name === newCourseId)
      console.log('找到的課程:', selectedCourse)
      
      if (selectedCourse) {
        await fetchSubjectsByCourseApi(selectedCourse.id)
      }
    } else {
      filteredSubjects.value = []
    }
  }
}, { immediate: false })

// ⭐ 修正：當科目改變時，使用科目 ID 獲取老師
watch(() => newCourse.subject, async (newSubjectId, oldSubjectId) => {
  console.log('科目選擇變化:', { newSubjectId, oldSubjectId })
  
  if (newSubjectId !== oldSubjectId) {
    // 清空老師選擇
    newCourse.teacher = ''
    
    // 獲取新的老師列表
    if (newSubjectId) {
      await fetchTeachersBySubjectApi(newSubjectId)
    } else {
      filteredTeachers.value = []
    }
  }
}, { immediate: false })


  const calculateLessonDate = (dayOfWeek) => {
  const dayMap = {
    '週一': 1, '週二': 2, '週三': 3, '週四': 4, 
    '週五': 5, '週六': 6, '週日': 0
  }
  
  const today = new Date()
  const currentDay = today.getDay()
  const targetDay = dayMap[dayOfWeek]
  
  // 計算到目標星期幾的天數差
  let daysDiff = targetDay - currentDay
  if (daysDiff < 0) {
    daysDiff += 7 // 如果是過去的日期，則取下週
  }
  
  const lessonDate = new Date(today)
  lessonDate.setDate(today.getDate() + daysDiff)
  
  // 返回 YYYY-MM-DD 格式
  return lessonDate.toISOString().split('T')[0]
}

// ⭐ 新增：將時間段轉換為時段數字的輔助函數
const convertTimeSlotToPeriod = (timeSlot) => {
  const timeSlotMap = {
    '18:00-19:00': { periodStart: 1, periodEnd: 1 },
    '19:00-20:00': { periodStart: 2, periodEnd: 2 },
    '20:00-21:00': { periodStart: 3, periodEnd: 3 },
    '21:00-22:00': { periodStart: 4, periodEnd: 4 }
  }
  
  return timeSlotMap[timeSlot] || { periodStart: 1, periodEnd: 1 }
}
  // 新增課程
 const addCourse = async () => {
  try {
   

    // 根據 courseId 找到對應的課程資訊
    const selectedCourse = courses.value.find(course => course.name === newCourse.courseId)
    if (!selectedCourse) {
      showNotification('請選擇有效的課程', 'error')
      return { success: false, message: '課程選擇無效' }
    }

    // 根據教室名稱找到教室ID
    const selectedRoom = rooms.value.find(room => room.name === newCourse.room)
    if (!selectedRoom) {
      showNotification('請選擇有效的教室', 'error')
      return { success: false, message: '教室選擇無效' }
     }

    // ⭐ 將星期和時間轉換為具體日期和時段
    const lessonDate = calculateLessonDate(newCourse.dayOfWeek)
    const { periodStart, periodEnd } = convertTimeSlotToPeriod(newCourse.timeSlot)

    // ⭐ 修正：準備符合後端期望格式的課程資料
    const courseData = {
      courseId: selectedCourse.id,        // 課程ID (數字)
      subjectId: newCourse.subject,       // 科目ID (數字)  
      teacherId: newCourse.teacher,       // 教師ID (數字)
      classroomId: selectedRoom.id,       // 教室ID (數字)
      periodStart: periodStart,           // 開始時段 (數字)
      periodEnd: periodEnd,               // 結束時段 (數字)
      lessonDate: lessonDate              // 課程日期 (字串 YYYY-MM-DD)
    }

    console.log('準備提交的課程資料:', courseData)

    // 調用 API 新增課程
    const response = await createScheduleCourse(courseData)
    
    // 重新載入數據
    await refreshAllData()
    
    resetForm()
    resetFormData()
    
    showForm.value = false
    showNotification('課程新增成功', 'success')
    
    return { success: true, message: '課程新增成功' }
  } catch (err) {
    console.error('新增課程失敗:', err)
    showNotification('課程新增失敗', 'error')
    return { success: false, message: '課程新增失敗' }
  }
}

  // 更新課程
  const editCourse = async (id, courseData) => {
    try {
      await updateScheduleCourse(id, courseData)
      await refreshAllData()
      showNotification('課程更新成功', 'success')
      return { success: true, message: '課程更新成功' }
    } catch (err) {
      console.error('更新課程失敗:', err)
      showNotification('課程更新失敗', 'error')
      return { success: false, message: '課程更新失敗' }
    }
  }
  
  // 刪除課程
  const removeCourse = async (course) => {
  try {
    if (!course || !course.id) {
      showNotification('課程資料無效', 'error')
      return { success: false, message: '課程資料無效' }
    }

    console.log('準備刪除課程:', course)

    // ⭐ 調用 API 刪除課程
    await deleteScheduleCourse(course.id)
    
    // ⭐ 重新載入數據，而不是手動修改本地數據
    await refreshAllData()
    
    showNotification('課程已刪除', 'success')
    return { success: true, message: '課程刪除成功' }
  } catch (err) {
    console.error('刪除課程失敗:', err)
    showNotification('刪除課程失敗', 'error')
    return { success: false, message: '刪除課程失敗' }
  }
}
  
  
  
  
  
  
 
  // ===== 表單管理方法 =====
  
  // 重置表單
  const resetForm = () => {
    Object.assign(newCourse, {
    courseId: '',    // 課程ID
    room: '', 
    subject: '',     // 重置科目
      teacher: '',        // 教室
    dayOfWeek: '',   // 星期幾
    timeSlot: ''   // 上課時間

  })
  }

  const resetFormData = () => {
  filteredSubjects.value = []
  filteredTeachers.value = []
  subjectsLoading.value = false
  teachersLoading.value = false
}
  
  // 切換表單顯示
  const toggleForm = () => {
    showForm.value = !showForm.value
    if (!showForm.value) {
      resetForm(),
      resetFormData()
    }
  }
  
  // 取消表單
  const cancelForm = () => {
    showForm.value = false
    resetForm(),
    resetFormData()
  }
  
  // 處理儲存格點擊
  const handleCellClick = (day, timeSlot) => {
  // ⭐ 使用 getCourseAtSlot 獲取課程，而不是直接訪問 scheduleData
  const course = getCourseAtSlot(day, timeSlot)
  
  if (course) {
    // 如果有課程，確認刪除
    if (confirm(`是否要刪除此課程？\n課程：${getCourseName(course.courseId)}\n教師：${getTeacherName(course.teacherId)}\n教室：${getClassroomName(course.classroomId)}`)) {
      removeCourse(course)
    }
  } else {
    // 如果沒有課程，打開新增表單
    newCourse.dayOfWeek = day
    newCourse.timeSlot = timeSlot
    showForm.value = true
  }
}

  // ===== 工具方法 =====
  
  // 匯出課程表
  const exportSchedule = async (format = 'csv') => {
    try {
      const response = await exportScheduleData(format)
      
      if (format === 'csv') {
        const blob = new Blob([response], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `schedule_${new Date().toISOString().split('T')[0]}.csv`
        link.click()
        URL.revokeObjectURL(url)
      }
      
      showNotification('課程表已匯出', 'success')
    } catch (err) {
      console.error('匯出失敗:', err)
      showNotification('匯出失敗', 'error')
    }
  }
  
  // 統一的資料重新整理方法
  const refreshAllData = async () => {
    await Promise.all([
      fetchSchedule(),
      fetchCourses(),
      fetchRooms(),
      fetchTeachers(),
      fetchSubjectList()
    ])
  }
  
  // 初始化數據
  const initializeData = async () => {
    // 確保日期已初始化
    if (!currentWeekStart.value || !currentWeekEnd.value) {
      initializeCurrentWeek()
    }
     fetchCurrentUser()
    await refreshAllData()
  }

  // ===== 通知方法 =====
  const showNotification = (message, type = 'info') => {
    // 創建通知元素
    const notification = document.createElement('div')
    notification.className = `notification notification-${type} show`
    notification.textContent = message
    
    // 添加樣式
    Object.assign(notification.style, {
      position: 'fixed',
      top: '20px',
      right: '20px',
      padding: '12px 24px',
      borderRadius: '8px',
      color: 'white',
      fontWeight: '500',
      zIndex: '9999',
      transform: 'translateX(0)',
      transition: 'transform 0.3s ease'
    })
    
    // 根據類型設置背景色
    const colors = {
      success: '#34a853',
      error: '#ea4335',
      warning: '#fbbc04',
      info: '#4285f4'
    }
    notification.style.backgroundColor = colors[type] || colors.info
    if (type === 'warning') notification.style.color = '#333'
    
    // 添加到頁面
    document.body.appendChild(notification)
    
    // 自動移除
    setTimeout(() => {
      notification.style.transform = 'translateX(100%)'
      setTimeout(() => {
        if (document.body.contains(notification)) {
          document.body.removeChild(notification)
        }
      }, 300)
    }, 3000)
  }

  // ⭐ 新增：根據星期和時間獲取課程的方法
const getCourseAtSlot = (day, timeSlot) => {
  // 將星期轉換為數字 (週一=1, 週二=2, ..., 週日=7)
  const dayMap = {
    '週一': 1,
    '週二': 2,
    '週三': 3,
    '週四': 4,
    '週五': 5,
    '週六': 6,
    '週日': 7
  }
  
  // 將時間段轉換為 periodStart 數字
  const timeSlotMap = {
    '18:00-19:00': 1,
    '19:00-20:00': 2,
    '20:00-21:00': 3,
    '21:00-22:00': 4
  }
  
  const dayNumber = dayMap[day]
  const periodNumber = timeSlotMap[timeSlot]
  
  if (!dayNumber || !periodNumber) {
    return null
  }
  
  // 檢查 scheduleData 是否為陣列格式
  if (Array.isArray(scheduleData.value)) {
    // 根據您的資料結構查找課程
    return scheduleData.value.find(course => {
      // 解析 lessonDate 得到星期幾
      const lessonDate = new Date(course.lessonDate)
      const lessonDayOfWeek = lessonDate.getDay() === 0 ? 7 : lessonDate.getDay() // 週日=7, 週一=1
      
      return lessonDayOfWeek === dayNumber && 
             course.periodStart === periodNumber
    })
  }
  
  // 如果是物件格式（舊的格式）
  if (scheduleData.value[day] && scheduleData.value[day][timeSlot]) {
    return scheduleData.value[day][timeSlot]
  }
  
  return null
}
const getCourseName = (courseId) => {
  const course = courses.value.find(c => c.id === courseId)
  return course ? course.name : `課程${courseId}`
}

// ⭐ 新增：根據課程資料獲取教師和教室名稱的方法
const getTeacherName = (teacherId) => {
  const teacher = teachers.value.find(t => t.id === teacherId)
  return teacher ? teacher.name : `教師${teacherId}`
}

const getClassroomName = (classroomId) => {
  const room = rooms.value.find(r => r.id === classroomId)
  return room ? room.name : `教室${classroomId}`
}

const getSubjectNameById = (subjectId) => {
  const subject = subjects.value.find(s => s.id === subjectId)
  return subject ? subject.name : `科目${subjectId}`
}
  

  // 在 return 中返回所有方法和狀態
  return {
    // 狀態
    loading,
    error,
    showForm,
    statistics,
    scheduleData,
    rooms,
    teachers,
    courses,
    newCourse,
    subjects,
    filteredSubjects,
    filteredTeachers,
    subjectsLoading,
    teachersLoading,
    
    // 常數
    daysOfWeek,
    timeSlots,
    
    // 計算屬性
    activeCourses,
    totalScheduledHours,
    uniqueTeachers,
    roomUtilization,
    getCurrentWeekDateRange,
    
    // 日期相關狀態
    currentWeekStart,
    currentWeekEnd,
    
    // 方法
    fetchSchedule,
    fetchRooms,
    fetchTeachers,
    fetchSubjectList,
    fetchCourses,
    addCourse,
    editCourse,
    removeCourse,
    setCourseFilter,
    setClassroomFilter,
    clearFilters,
    getUserRoleText,
    getUserRoleIcon,
    currentUser,
    hasActiveFilters,
    filterParams,

    resetForm,
    resetFormData,
    fetchSubjectsByCourseApi,
    fetchTeachersBySubjectApi,
    toggleForm,
    cancelForm,
    handleCellClick,
    exportSchedule,
    refreshAllData,
    initializeData,
    showNotification,
    getCourseAtSlot,
    getCourseName,
    getTeacherName,
    getClassroomName,
    getSubjectNameById,

    // 週期相關方法
    goToPreviousWeek,
    goToNextWeek,
    goToCurrentWeek,
    initializeCurrentWeek,
    
    // 工具方法
    formatDateForAPI,
    calculateWeekRange
  }
}