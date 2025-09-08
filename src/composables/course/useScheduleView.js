// composables/useScheduleView.js - 課表查詢數據管理 (只讀版本)
import { ref, computed, reactive } from 'vue'
import { 
  fetchClassroom,
  fetchStatistics,
  fetchScheduleData,
  exportScheduleData,
  fetchSubjects,
  fetchCourseList,
  fetchTeacherList
} from '@/api/course/schedule'

export function useScheduleView() {
  // ===== 基礎狀態 =====
  const loading = ref(false)
  const error = ref('')
  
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

  // 計算當前週的開始和結束日期
  const calculateWeekRange = (date = new Date()) => {
    console.log('📍 calculateWeekRange 輸入參數:', {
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
      formattedEnd: endOfWeek.toISOString().split('T')[0]
    })
    
    return result
  }

  // 格式化日期為 YYYY-MM-DD
  const formatDateForAPI = (date) => {
    if (!date || !(date instanceof Date)) {
      return new Date().toISOString().split('T')[0]
    }
    return date.toISOString().split('T')[0]
  }

  // 使用計算好的日期來初始化 ref
  const { startOfWeek: initialStart, endOfWeek: initialEnd } = calculateWeekRange()
  const currentWeekStart = ref(initialStart)
  const currentWeekEnd = ref(initialEnd)

  console.log('🎯 初始日期狀態設置:', {
    initialStart: initialStart.toString(),
    initialEnd: initialEnd.toString(),
    currentWeekStart: currentWeekStart.value?.toString(),
    currentWeekEnd: currentWeekEnd.value?.toString()
  })
  
  // ===== 常數 =====
  const daysOfWeek = ['週一', '週二', '週三', '週四', '週五', '週六', '週日']
  const timeSlots = ['18:00-19:00', '19:00-20:00', '20:00-21:00', '21:00-22:00']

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
  const getCurrentWeekDateRange = computed(() => {
    console.log('📍 getCurrentWeekDateRange 計算中:', {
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
          totalCourses: data.totalCourses || 0,
          activeTeachers: data.activeTeachers || 0,
          roomUsageRate: data.roomUsageRate || 0
        }
      } 
    } catch (err) {
      console.error('獲取統計數據失敗:', err)
      // 使用本地計算的數據作為後備（基於當前週）
    }
  }

  // 課表選擇器
  const filterParams = reactive({
    roomId: null,       // 教室ID篩選
    courseId: null,     // 課程ID篩選
  })
  
  const currentUser = ref(null)

  // 修改 fetchCurrentUser 方法
  // ✅ 修改 fetchCurrentUser 方法 (第 196 行附近)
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
    
    // ⭐ 設置用戶資訊 (根據您的 localStorage 格式)
    currentUser.value = {
      id: userInfo.id,           // 從 userInfo.userId 獲取
      name: userInfo.name,           // 從 userInfo.name 獲取
      role: userInfo.role,           // 從 userInfo.role 獲取
      email: userInfo.email,         // 額外的 email 資訊
         // 額外的 username 資訊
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
        userId: currentUser.value.id || null
      }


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

  // 課程選擇器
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

  // 課程列表
  const fetchCourses = async () => {
    try {
      const response = await fetchCourseList()
      const data = extractDataFromApiResponse(response)
      courses.value = Array.isArray(data) ? data : []
    } catch (err) {
      console.error('獲取課程列表失敗:', err)
    }
  }

  // 科目列表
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

  // 初始化當前週
  const initializeCurrentWeek = () => {
    console.log('🚀 initializeCurrentWeek 開始執行')
    console.log('當前日期狀態已經正確初始化:', {
      currentWeekStart: currentWeekStart.value?.toString(),
      currentWeekEnd: currentWeekEnd.value?.toString()
    })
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

  // 根據星期和時間獲取課程的方法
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

  // 根據課程資料獲取教師和教室名稱的方法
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
    statistics,
    scheduleData,
    rooms,
    teachers,
    courses,
    subjects,
    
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
    setCourseFilter,
    setClassroomFilter,
    clearFilters,
    getUserRoleText,
    getUserRoleIcon,
    currentUser,
    hasActiveFilters,
    filterParams,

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