<template>
  <div class="enrollment-page">
    <!-- 課程選擇頁面 -->
    <div v-if="currentStep === 'selection'" id="course-selection">
      <PageTitleBar
        title="課程報名系統"
        subtitle="瀏覽課程介紹，選擇適合的課程進行報名"
      />

      <!-- 課程篩選 -->
      <BaseSection shadow="sm" padding="md">
        <div class="filter-toolbar">
          <BaseSelect
            v-model="filters.type"
            :options="[
              { label: '所有類型', value: '' },
              { label: '普通課程', value: '普通課程' },
              { label: '先修課程', value: '先修課程' },
            ]"
            placeholder="選擇課程類型"
          />
          <BaseSelect
            v-model="filters.status"
            :options="[
              { label: '所有狀態', value: '' },
              { label: '開放報名', value: 'active' },
              { label: '暫停報名', value: 'inactive' },
            ]"
            placeholder="選擇課程狀態"
          />
          <div class="search-input-container">
            <BaseInput
              v-model="filters.searchKeyword"
              placeholder="搜尋課程名稱或說明..."
              @input="handleSearchInput"
            />
            <div v-if="searchStats.total > 0" class="search-stats">
              找到 {{ searchStats.filtered }} / {{ searchStats.total }} 個課程
            </div>
          </div>
          <BaseButton variant="ghost" @click="clearFilters">清除篩選</BaseButton>
        </div>
      </BaseSection>

      <!-- 課程列表 -->
      <BaseSection shadow="sm" padding="md">
        <template #header>
          <h3>課程列表</h3>
        </template>

        <div v-if="loading.courses" class="loading-state">
          <Skeleton height="200px" />
          <Skeleton height="200px" />
          <Skeleton height="200px" />
        </div>

        <div v-else-if="filteredCourses.length === 0" class="no-results">
          <h3>找不到符合條件的課程</h3>
          <p>請嘗試調整篩選條件或搜尋關鍵字</p>
          <BaseButton variant="ghost" @click="clearFilters">清除所有篩選</BaseButton>
        </div>

        <div v-else class="course-grid">
          <div
            v-for="course in filteredCourses"
            :key="course.id"
            class="course-card"
            :class="{
              selected: selectedCourseId === course.id,
              unavailable: !isRegistrationOpen(course),
              'search-highlight': isHighlighted(course),
            }"
            @click="selectCourse(course)"
          >
            <div class="course-image" :class="getCourseTypeClass(course.type)">
              <!-- 顯示課程圖片或後備圖標 -->
              <img 
                v-if="getCourseImageUrl(course.id)" 
                :src="getCourseImageUrl(course.id)" 
                :alt="course.name"
                class="course-image-img"
                @error="handleImageError(course.id)"
              />
              <div 
                v-else 
                class="course-icon-fallback"
                :class="getCourseTypeClass(course.type)"
              >
                <span>{{ getCourseIcon(course.type) }}</span>
              </div>
              
              <div
                class="course-status-overlay"
                :class="getStatusClass(course)"
              >
                {{ getStatusText(course) }}
              </div>
            </div>
            <div class="course-content">
              <div class="course-title" v-html="highlightSearchTerm(course.name)"></div>
              <div class="course-subtitle" v-html="highlightSearchTerm(course.description || '課程說明')">
              </div>
              <div class="course-info">
                <div class="info-item">
                  <span class="info-icon">📅</span>
                  <span
                    >{{ formatDate(course.startDate) }} -
                    {{ formatDate(course.endDate) }}</span
                  >
                </div>
                <div class="info-item">
                  <span class="info-icon">📝</span>
                  <span>{{ course.type }}</span>
                </div>
                <div class="info-item">
                  <span class="info-icon">👥</span>
                  <span
                    >{{ course.minCapacity }} - {{ course.maxCapacity }}人</span
                  >
                </div>
                <div class="info-item">
                  <span class="info-icon">📋</span>
                  <span
                    >報名至 {{ formatDate(course.registrationEndDate) }}</span
                  >
                </div>
              </div>
              <div class="course-footer">
                <div class="course-price">
                  NT$ {{ course.fee.toLocaleString() }}
                </div>
                <div class="course-actions">
                  <BaseButton
                    size="sm"
                    variant="ghost"
                    @click.stop="showCourseDetail(course)"
                  >
                    詳情
                  </BaseButton>
                  <BaseButton
                    v-if="isRegistrationOpen(course)"
                    size="sm"
                    variant="primary"
                    @click.stop="selectCourse(course)"
                  >
                    選擇
                  </BaseButton>
                  <BaseButton v-else size="sm" disabled>
                    {{ getUnavailableReason(course) }}
                  </BaseButton>
                </div>
              </div>
            </div>
          </div>
        </div>

        <template #footer>
          <div class="section-footer">
            <BaseButton
              variant="primary"
              size="lg"
              :disabled="!selectedCourseId"
              @click="proceedToForm"
            >
              進入報名表單
            </BaseButton>
          </div>
        </template>
      </BaseSection>
    </div>

    <!-- 報名表單頁面 -->
    <div v-if="currentStep === 'form'" id="registration-form">
      <PageTitleBar title="課程報名表" subtitle="請填寫完整的報名資訊" />

      <!-- 已選擇課程資訊 -->
      <BaseSection shadow="sm" padding="md">
        <template #header>
          <h3>已選擇課程</h3>
        </template>

        <div v-if="selectedCourse" class="selected-course-info">
          <div><strong>課程名稱:</strong> {{ selectedCourse.name }}</div>
          <div><strong>課程類型:</strong> {{ selectedCourse.type }}</div>
          <div>
            <strong>課程費用:</strong> NT$
            {{ selectedCourse.fee.toLocaleString() }}
          </div>
          <div>
            <strong>上課期間:</strong>
            {{ formatDate(selectedCourse.startDate) }} -
            {{ formatDate(selectedCourse.endDate) }}
          </div>
          <div>
            <strong>報名期限:</strong>
            {{ formatDate(selectedCourse.registrationEndDate) }}
          </div>
          <div>
            <strong>人數限制:</strong> {{ selectedCourse.minCapacity }} -
            {{ selectedCourse.maxCapacity }}人
          </div>
        </div>

        <!-- 課程科目列表 -->
        <div v-if="courseSubjects.length > 0" class="course-subjects">
          <h4>課程科目:</h4>
          <div class="subjects-grid">
            <div
              v-for="subject in courseSubjects"
              :key="subject.id"
              class="subject-badge"
            >
              {{ subject.name }}
            </div>
          </div>
        </div>
      </BaseSection>

      <!-- 報名類型選擇 -->
      <BaseSection shadow="sm" padding="md">
        <template #header>
          <h3>報名類型</h3>
        </template>

        <div class="registration-type-selector">
          <label class="radio-group">
            <input
              type="radio"
              value="existing"
              v-model="registrationType"
              @change="resetForm"
            />
            <span>現有學生報名</span>
          </label>
          <label class="radio-group">
            <input
              type="radio"
              value="new"
              v-model="registrationType"
              @change="resetForm"
            />
            <span>新生申請</span>
          </label>
        </div>
      </BaseSection>

      <!-- 現有學生報名 - 顯示當前用戶資訊 -->
      <BaseSection
        v-if="registrationType === 'existing'"
        shadow="sm"
        padding="md"
      >
        <template #header>
          <h3>報名學生資訊</h3>
        </template>

        <div v-if="loading.userInfo" class="loading-state">
          <Skeleton height="100px" />
        </div>

        <div v-else-if="currentUser" class="current-user-info">
          <div class="user-info-grid">
            <div><strong>學生姓名:</strong> {{ currentUser.name }}</div>
            <div><strong>學號:</strong> {{ currentUser.account }}</div>
            <div><strong>Email:</strong> {{ currentUser.email }}</div>
            <div><strong>手機號碼:</strong> {{ currentUser.phone || '未設定' }}</div>
            <div><strong>年級:</strong> {{ getGradeText(currentUser.grade) }}</div>
            <div><strong>性別:</strong> {{ currentUser.gender || '未設定' }}</div>
          </div>
          
          <div class="user-info-note">
            <p>📝 如需修改個人資訊，請前往「個人設定」頁面</p>
          </div>
        </div>

        <div v-else class="error-state">
          <p>❌ 無法載入學生資訊，請重新登入</p>
        </div>
      </BaseSection>

      <!-- 新生申請表單 -->
      <div v-if="registrationType === 'new'" class="new-student-form">
        <!-- 學生基本資料 -->
        <BaseSection shadow="sm" padding="md">
          <template #header>
            <h3>學生基本資料</h3>
          </template>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">學生姓名 *</label>
              <BaseInput
                v-model="form.studentName"
                placeholder="請輸入學生姓名"
              />
            </div>
            <div class="form-group">
              <label class="form-label">帳號 *</label>
              <BaseInput
                v-model="form.studentAccount"
                placeholder="請輸入登入帳號"
              />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Email *</label>
              <BaseInput
                v-model="form.studentEmail"
                type="email"
                placeholder="example@email.com"
              />
            </div>
            <div class="form-group">
              <label class="form-label">手機號碼</label>
              <BaseInput
                v-model="form.studentPhone"
                type="tel"
                placeholder="0912-345-678"
              />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">性別</label>
              <BaseSelect
                v-model="form.studentGender"
                :options="[
                  { label: '請選擇性別', value: '' },
                  { label: '男', value: '男' },
                  { label: '女', value: '女' },
                ]"
                placeholder="請選擇性別"
              />
            </div>
            <div class="form-group">
              <label class="form-label">生日</label>
              <BaseInput v-model="form.studentBirthday" type="date" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">年級</label>
              <BaseSelect
                v-model="form.studentGrade"
                :options="[
                  { label: '請選擇年級', value: '' },
                  { label: '國一', value: '1' },
                  { label: '國二', value: '2' },
                  { label: '國三', value: '3' },
                ]"
                placeholder="請選擇年級"
              />
            </div>
            <div class="form-group">
              <label class="form-label">地址</label>
              <BaseInput
                v-model="form.studentAddress"
                placeholder="請輸入完整地址"
              />
            </div>
          </div>
        </BaseSection>

        <!-- 監護人資訊 -->
        <BaseSection shadow="sm" padding="md">
          <template #header>
            <h3>監護人聯絡資訊</h3>
          </template>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">監護人姓名 *</label>
              <BaseInput
                v-model="form.guardianName"
                placeholder="請輸入監護人姓名"
              />
            </div>
            <div class="form-group">
              <label class="form-label">監護人電話 *</label>
              <BaseInput
                v-model="form.guardianPhone"
                type="tel"
                placeholder="請輸入監護人電話"
              />
            </div>
          </div>
        </BaseSection>
      </div>

      <!-- 報名備註 -->
      <BaseSection shadow="sm" padding="md">
        <template #header>
          <h3>報名備註</h3>
        </template>

        <div class="form-group">
          <label class="form-label">特殊需求或說明</label>
          <textarea
            v-model="form.remark"
            class="form-textarea"
            rows="3"
            placeholder="請輸入特殊需求、身體狀況、聯絡注意事項等"
          ></textarea>
        </div>

        <template #footer>
          <div class="form-actions">
            <BaseButton variant="ghost" @click="goBackToCourseSelection">
              返回課程選擇
            </BaseButton>
            <div class="action-group">
              <BaseButton variant="secondary" @click="resetForm">
                清除表單
              </BaseButton>
              <BaseButton
                variant="primary"
                size="lg"
                :disabled="!isFormValid"
                :loading="isSubmitting"
                @click="submitRegistration"
              >
                {{ registrationType === "existing" ? "確認報名" : "提交申請" }}
              </BaseButton>
            </div>
          </div>
        </template>
      </BaseSection>
    </div>

    <!-- 課程詳情彈窗 -->
    <BaseModal :open="showModal" :title="modalCourse?.name" @close="closeModal">
      <div v-if="modalCourse" class="modal-course-detail">
        <!-- 課程圖片區域 -->
        <div v-if="getCourseImageUrl(modalCourse.id)" class="detail-image-section">
          <img 
            :src="getCourseImageUrl(modalCourse.id)" 
            :alt="modalCourse.name"
            class="detail-course-image"
          />
        </div>
        <div class="detail-section">
          <div class="detail-title">課程資訊</div>
          <div class="course-detail-grid">
            <div><strong>課程類型：</strong>{{ modalCourse.type }}</div>
            <div>
              <strong>課程費用：</strong>NT$
              {{ modalCourse.fee?.toLocaleString() }}
            </div>
            <div>
              <strong>人數限制：</strong>{{ modalCourse.minCapacity }} -
              {{ modalCourse.maxCapacity }}人
            </div>
            <div>
              <strong>課程狀態：</strong>{{ getStatusText(modalCourse) }}
            </div>
            <div>
              <strong>開課日期：</strong>{{ formatDate(modalCourse.startDate) }}
            </div>
            <div>
              <strong>結束日期：</strong>{{ formatDate(modalCourse.endDate) }}
            </div>
            <div>
              <strong>報名開始：</strong
              >{{ formatDate(modalCourse.registrationStartDate) }}
            </div>
            <div>
              <strong>報名截止：</strong
              >{{ formatDate(modalCourse.registrationEndDate) }}
            </div>
          </div>
        </div>

        <div v-if="modalCourseSubjects.length > 0" class="detail-section">
          <div class="detail-title">課程科目</div>
          <div class="subjects-list">
            <div
              v-for="subject in modalCourseSubjects"
              :key="subject.id"
              class="subject-item"
            >
              <strong>{{ subject.name }}</strong>
              <p v-if="subject.description">{{ subject.description }}</p>
            </div>
          </div>
        </div>

        <div v-if="modalCourse.remark" class="detail-section">
          <div class="detail-title">備註</div>
          <div class="detail-content">{{ modalCourse.remark }}</div>
        </div>
      </div>

      <template #footer>
        <BaseButton
          v-if="isRegistrationOpen(modalCourse)"
          variant="primary"
          @click="
            selectCourseFromModal(modalCourse);
            closeModal();
          "
        >
          選擇此課程
        </BaseButton>
        <BaseButton v-else disabled>
          {{ getUnavailableReason(modalCourse) }}
        </BaseButton>
      </template>
    </BaseModal>

    <!-- Toast 通知 -->
    <ToastHost :messages="toastMessages" @close="removeToast" />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, watch } from "vue";
import axios from "axios";
import { API_BASE_URL } from "@/config/api.js";

// 導入基礎組件
import PageTitleBar from "@/components/base/PageTitleBar.vue";
import BaseSection from "@/components/base/BaseSection.vue";
import BaseInput from "@/components/base/BaseInput.vue";
import BaseSelect from "@/components/base/BaseSelect.vue";
import BaseButton from "@/components/base/BaseButton.vue";
import BaseModal from "@/components/base/BaseModal.vue";
import Skeleton from "@/components/base/Skeleton.vue";
import ToastHost from "@/components/base/ToastHost.vue";

// 響應式數據
const currentUser = ref(null);
const currentStep = ref("selection");
const selectedCourseId = ref(null);
const selectedCourse = ref(null);
const showModal = ref(false);
const modalCourse = ref(null);
const modalCourseSubjects = ref([]);
const courseSubjects = ref([]);
const isSubmitting = ref(false);
const registrationType = ref("existing");
const toastMessages = ref([]);

// 搜尋相關
let searchTimeout = null;

// Toast 相關方法
let toastIdCounter = 0;
const showToast = (text, type = "info") => {
  const id = ++toastIdCounter;
  toastMessages.value.push({ id, text, type });
  setTimeout(() => removeToast(id), 5000);
};
const removeToast = (id) => {
  const index = toastMessages.value.findIndex((msg) => msg.id === id);
  if (index > -1) toastMessages.value.splice(index, 1);
};

// 創建配置好的 axios 實例
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// 添加 JWT Token 攔截器
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("jwtToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 添加響應攔截器處理 401
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      showToast("登入已過期，請重新登入", "error");
      localStorage.removeItem("jwtToken");
      localStorage.removeItem("userId");
      localStorage.removeItem("userRole");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// 載入狀態
const loading = reactive({
  courses: false,
  subjects: false,
  userInfo: false,
});

// 篩選條件
const filters = reactive({
  type: "",
  status: "",
  searchKeyword: "",
});

// 表單數據 - 整合兩種類型的報名
const form = reactive({
  courseId: "",
  // 現有學生字段
  studentId: "",
  // 新生申請字段
  studentName: "",
  studentAccount: "",
  studentEmail: "",
  studentPhone: "",
  studentGender: "",
  studentBirthday: "",
  studentGrade: "",
  studentAddress: "",
  guardianName: "",
  guardianPhone: "",
  // 共用字段
  remark: "",
});

// 課程數據
const courses = ref([]);
const allCourses = ref([]);
const courseImages = reactive({});

// API 調用函數
const api = {
  async getCourseImageStatus(courseId) {
    try {
      const response = await apiClient.get(`/api/course/image/status?courseId=${courseId}`)
      console.log('課程圖片狀態:', response)
      return response.data
    } catch (error) {
      console.error('檢查課程圖片失敗:', error)
      return { hasImage: false }
    }
  },

  async getCourses() {
    try {
      const response = await apiClient.get("/api/course/all");
      return response.data;
    } catch (error) {
      console.error("獲取課程列表失敗:", error);
      throw error;
    }
  },

  async getSubjectsByCourse(courseId) {
    try {
      const response = await apiClient.get(
        `/api/course/subjectByCourse`,
        { params: { courseId } }
      );
      return response.data;
    } catch (error) {
      console.error("獲取課程科目失敗:", error);
      throw error;
    }
  },

  async getCurrentUser() {
    try {
      const userInfoString = localStorage.getItem("userInfo");
      if (!userInfoString) {
        throw new Error("未找到用戶資訊");
      }
      
      const userInfo = JSON.parse(userInfoString);
 
      try {
        const response = await apiClient.get(`/api/member/profile?id=${userInfo.id}`);
        console.log("從 API 獲取的詳細用戶資訊:", response.data);

        return {
          data: {
            id: response.data.member.id,
            name: response.data.member.name,
            email: response.data.member.email,
            phone: response.data.member.phone,
            username: response.data.member.username,
            role: response.data.member.role,
            account: response.data.member.username || response.data.member.email,
            grade: response.data.student.grade || '未設定',
            gender: response.data.student.gender || '未設定'
          }
        };
      } catch (apiError) {
        console.warn("嘗試 /api/member/profile 失敗，嘗試其他端點:", apiError.message);
      }
    } catch (error) {
      console.error("獲取用戶資訊失敗:", error);
      throw error;
    }
  },

  async submitRegistration(data) {
    try {
      const response = await apiClient.post("/api/registration/submit", data);
      return response.data;
    } catch (error) {
      console.error("提交報名失敗:", error);
      throw error;
    }
  },

  async createPayment(data) {
    try {
      const response = await apiClient.post("/apicreatePayment", data);
      return response.data;
    } catch (error) {
      console.error("建立繳費單失敗:", error);
      throw error;
    }
  },
};

// 計算屬性
const filteredCourses = computed(() => {
  let filtered = [...allCourses.value];

  // 課程類型篩選
  if (filters.type) {
    filtered = filtered.filter((course) => course.type === filters.type);
  }

  // 課程狀態篩選  
  if (filters.status) {
    filtered = filtered.filter((course) => course.status === filters.status);
  }

  // 搜尋關鍵字篩選 - 支援多個關鍵字
  if (filters.searchKeyword.trim()) {
    const keywords = filters.searchKeyword
      .trim()
      .toLowerCase()
      .split(/\s+/) // 支援空格分隔多個關鍵字
      .filter(keyword => keyword.length > 0);
    
    filtered = filtered.filter((course) => {
      const searchText = [
        course.name,
        course.description || '',
        course.type,
      ].join(' ').toLowerCase();
      
      // 所有關鍵字都要匹配（AND 邏輯）
      return keywords.every(keyword => 
        searchText.includes(keyword)
      );
    });
  }

  return filtered;
});

// 搜尋統計
const searchStats = computed(() => ({
  total: allCourses.value.length,
  filtered: filteredCourses.value.length,
}));

const isFormValid = computed(() => {
  if (!form.courseId) return false;

  if (registrationType.value === "existing") {
    // 現有學生報名只需要有當前用戶資訊
    return !!currentUser.value;
  } else {
    // 新生申請需要填寫必填欄位
    return !!(
      form.studentName &&
      form.studentAccount &&
      form.studentEmail &&
      form.guardianName &&
      form.guardianPhone
    );
  }
});

// 工具函數
const getGradeText = (grade) => {
  const gradeMap = {
    1: '國一',
    2: '國二', 
    3: '國三',
    '1': '國一',
    '2': '國二',
    '3': '國三'
  };
  return gradeMap[grade] || `${grade}年級`;
};

const formatDate = (dateString) => {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleDateString("zh-TW");
};

const isRegistrationOpen = (course) => {
  if (!course) return false;
  if (course.status !== "active") return false;

  const now = new Date();
  const regStart = new Date(course.registrationStartDate);
  const regEnd = new Date(course.registrationEndDate);

  return now >= regStart && now <= regEnd;
};

const getUnavailableReason = (course) => {
  if (!course) return "無法報名";
  if (course.status !== "active") return "課程未開放";

  const now = new Date();
  const regStart = new Date(course.registrationStartDate);
  const regEnd = new Date(course.registrationEndDate);

  if (now < regStart) return "報名未開始";
  if (now > regEnd) return "報名已截止";

  return "無法報名";
};

const getCourseTypeClass = (type) => {
  switch (type) {
    case "普通課程":
      return "general";
    case "先修課程":
      return "advanced";
    default:
      return "general";
  }
};

const getCourseIcon = (type) => {
  switch (type) {
    case "普通課程":
      return "📚";
    case "先修課程":
      return "🎓";
    default:
      return "📖";
  }
};

const getStatusClass = (course) => {
  if (!course) return "status-unavailable";
  if (isRegistrationOpen(course)) return "status-available";
  return "status-unavailable";
};

const getStatusText = (course) => {
  if (!course) return "未知狀態";
  if (isRegistrationOpen(course)) return "開放報名";
  if (course.status !== "active") return "暫停報名";

  const now = new Date();
  const regStart = new Date(course.registrationStartDate);
  const regEnd = new Date(course.registrationEndDate);

  if (now < regStart) return "報名未開始";
  if (now > regEnd) return "報名已截止";

  return "無法報名";
};

// 搜尋相關方法
const handleSearchInput = (event) => {
  // 清除之前的計時器
  if (searchTimeout) {
    clearTimeout(searchTimeout);
  }
  
  // 設定新的計時器，實現防抖效果
  searchTimeout = setTimeout(() => {
    console.log('搜尋關鍵字:', filters.searchKeyword);
  }, 300);
};

// 判斷課程是否應該高亮顯示
const isHighlighted = (course) => {
  if (!filters.searchKeyword.trim()) return false;
  
  const keywords = filters.searchKeyword
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(keyword => keyword.length > 0);
  
  const searchText = [
    course.name,
    course.description || '',
    course.type,
  ].join(' ').toLowerCase();
  
  return keywords.some(keyword => searchText.includes(keyword));
};

// 高亮搜尋關鍵字
const highlightSearchTerm = (text) => {
  if (!filters.searchKeyword.trim() || !text) return text;
  
  const keywords = filters.searchKeyword
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(keyword => keyword.length > 0);
  
  let highlightedText = text;
  
  keywords.forEach(keyword => {
    const regex = new RegExp(`(${keyword})`, 'gi');
    highlightedText = highlightedText.replace(regex, '<mark>$1</mark>');
  });
  
  return highlightedText;
};

// 載入用戶資訊
const fetchCurrentUser = async () => {
  loading.userInfo = true;
  try {
    const response = await api.getCurrentUser();
    
    if (response.data) {
      currentUser.value = response.data;
      // 如果是現有學生報名，自動設置學生ID
      if (registrationType.value === "existing") {
        form.studentId = currentUser.value.id;
      }
      console.log("當前用戶資訊:", currentUser.value);
    }
  } catch (error) {
    showToast("載入用戶資訊失敗", "error");
    console.error("載入用戶資訊失敗:", error);
  } finally {
    loading.userInfo = false;
  }
};

// 方法
const fetchCourses = async () => {
  loading.courses = true;
  try {
    const response = await api.getCourses();
    if (response.data) {
      allCourses.value = response.data;
      await loadAllCourseImages();
    }
  } catch (error) {
    showToast("獲取課程失敗", "error");
  } finally {
    loading.courses = false;
  }
};

const fetchCourseSubjects = async (courseId) => {
  if (!courseId) return;

  loading.subjects = true;
  try {
    const response = await api.getSubjectsByCourse(courseId);
    if (response.data) {
      courseSubjects.value = response.data;
    }
  } catch (error) {
    console.error("獲取課程科目失敗:", error);
    courseSubjects.value = [];
  } finally {
    loading.subjects = false;
  }
};

const selectCourse = async (course) => {
  if (!isRegistrationOpen(course)) {
    showToast(getUnavailableReason(course), "error");
    return;
  }

  selectedCourseId.value = course.id;
  selectedCourse.value = course;
  form.courseId = course.id;

  await fetchCourseSubjects(course.id);
};

const selectCourseFromModal = (course) => {
  selectCourse(course);
};

const proceedToForm = () => {
  if (!selectedCourseId.value) {
    showToast("請先選擇課程", "error");
    return;
  }
  currentStep.value = "form";
};

const goBackToCourseSelection = () => {
  currentStep.value = "selection";
};

const showCourseDetail = async (course) => {
  modalCourse.value = course;

  try {
    const response = await api.getSubjectsByCourse(course.id);
    if (response.data) {
      modalCourseSubjects.value = response.data;
    }
  } catch (error) {
    modalCourseSubjects.value = [];
  }

  showModal.value = true;
};

const closeModal = () => {
  showModal.value = false;
  modalCourse.value = null;
  modalCourseSubjects.value = [];
};

const clearFilters = () => {
  filters.type = "";
  filters.status = "";
  filters.searchKeyword = "";
  
  // 清除搜尋計時器
  if (searchTimeout) {
    clearTimeout(searchTimeout);
    searchTimeout = null;
  }
};

const resetForm = () => {
  // 保留課程ID，重置其他欄位
  const courseId = form.courseId;
  Object.keys(form).forEach((key) => {
    if (key !== "courseId") {
      form[key] = "";
    }
  });
  form.courseId = courseId;
  
  // 如果是現有學生報名且有當前用戶，重新設置學生ID
  if (registrationType.value === "existing" && currentUser.value) {
    form.studentId = currentUser.value.id;
  }
};

const submitRegistration = async () => {
  console.log("submitRegistration 被觸發了");
  
  if (!isFormValid.value) {
    showToast("請填寫所有必填欄位", "error");
    return;
  }

  isSubmitting.value = true;

  try {
    // 根據報名類型構建不同的數據
    let data = { ...form };
    let studentId;

    if (registrationType.value === "existing") {
      // 現有學生報名 - 使用當前用戶
      if (!currentUser.value) {
        showToast("用戶資訊載入失敗，請重新登入", "error");
        return;
      }
      
      data = {
        courseId: form.courseId,
        studentId: currentUser.value.id,
        remark: form.remark || "",
      };
      studentId = currentUser.value.id;
      
      console.log("現有學生報名數據:", data);
    } else {
      // 新生申請 - 清理不需要的字段
      delete data.studentId;
      if (data.studentGrade) {
        data.studentGrade = parseInt(data.studentGrade);
      }
      
      console.log("新生申請數據:", data);
    }

    // 提交報名
    const result = await api.submitRegistration(data);
    console.log("報名結果:", result);

    // 獲取學生ID（新生申請時從result中獲取）
    if (registrationType.value === "new" && result.studentId) {
      studentId = result.studentId;
    }

    // 建立繳費單
    if (studentId && courseSubjects.value.length > 0) {
      const paymentData = {
        student_id: studentId,
        course_id: form.courseId,
        start_date: selectedCourse.value.startDate,
        end_date: selectedCourse.value.endDate,
        due_date: selectedCourse.value.registrationEndDate,
        discount_scholar: "0",
        discount_sibling: "0",
        net_amount: selectedCourse.value.fee,
        remark: form.remark,
        paymentItems: courseSubjects.value.map((subject) => ({
          subjectId: subject.id,
          amount: selectedCourse.value.fee,
          payStatus: "unpaid",
          paydate: selectedCourse.value.registrationEndDate,
          remark: "",
        })),
      };

      console.log("繳費單數據:", paymentData);
      
      try {
        const paymentResult = await api.createPayment(paymentData);
        console.log("繳費單結果:", paymentResult);
        showToast("報名成功！繳費通知單已建立", "success");
      } catch (paymentError) {
        console.error("建立繳費單失敗:", paymentError);
        showToast("報名成功，但建立繳費單失敗", "warning");
      }
    } else {
      showToast(`${registrationType.value === "existing" ? "報名" : "申請"}成功！`, "success");
    }

    // 重置表單和狀態
    resetForm();
    currentStep.value = "selection";
    selectedCourseId.value = null;
    selectedCourse.value = null;
    courseSubjects.value = [];

  } catch (error) {
    console.error("報名失敗:", error);
    showToast(`報名失敗：${error.message || '請稍後再試'}`, "error");
  } finally {
    isSubmitting.value = false;
  }
};

const checkCourseImage = async (courseId) => {
  if (!courseId) return null;
  
  try {
    const response = await api.getCourseImageStatus(courseId);
    if (response.hasImage) {
      courseImages[courseId] = `${response.imageUrl}&t=${Date.now()}`;
    } else {
      courseImages[courseId] = null;
    }
    return courseImages[courseId];
  } catch (error) {
    courseImages[courseId] = null;
    return null;
  }
};

// 載入所有課程圖片
const loadAllCourseImages = async () => {
  if (!allCourses.value.length) return;
  
  const promises = allCourses.value.map(course => checkCourseImage(course.id));
  await Promise.all(promises);
};

// 獲取課程圖片 URL
const getCourseImageUrl = (courseId) => {
  const url = courseImages[courseId];
  if (!url) return null;
  // 若已經是完整網址就直接回傳
  if (url.startsWith('http')) return url;
  return API_BASE_URL + url;
};

// 圖片載入錯誤處理
const handleImageError = (courseId) => {
  courseImages[courseId] = null;
};

// 監聽器
watch(
  () => selectedCourseId.value,
  (newId) => {
    if (newId) {
      fetchCourseSubjects(newId);
    }
  }
);

watch(
  () => registrationType.value,
  (newType) => {
    // 切換報名類型時，重置表單並重新載入用戶資訊
    resetForm();
    if (newType === "existing") {
      fetchCurrentUser();
    }
  }
);

// 生命週期
onMounted(() => {
  fetchCourses();
  fetchCurrentUser();
});

onUnmounted(() => {
  if (searchTimeout) {
    clearTimeout(searchTimeout);
  }
});   
</script>

<style scoped>
/* 搜尋相關樣式 */
.search-input-container {
  position: relative;
  flex: 1;
  min-width: 200px;
}

.search-stats {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: white;
  border: 1px solid #e5e7eb;
  border-top: none;
  border-radius: 0 0 6px 6px;
  padding: 8px 12px;
  font-size: 0.8rem;
  color: #6b7280;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  z-index: 10;
}

.filter-toolbar {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  align-items: flex-start; /* 改為 flex-start 以配合搜尋統計 */
}

/* 空搜尋結果樣式 */
.no-results {
  text-align: center;
  padding: 40px 20px;
  color: #6b7280;
}

.no-results h3 {
  margin-bottom: 8px;
  color: #374151;
}

.no-results p {
  margin-bottom: 16px;
}

/* 搜尋結果高亮 */
:deep(mark) {
  background: linear-gradient(120deg, #fef3c7 0%, #fef3c7 100%);
  background-repeat: no-repeat;
  background-size: 100% 0.5em;
  background-position: 0 88%;
  padding: 0 2px;
  border-radius: 2px;
  font-weight: 500;
}

.course-card.search-highlight {
  border-left: 4px solid #f59e0b;
}

.course-card.search-highlight:hover {
  border-left-color: #d97706;
}

/* 當前用戶資訊樣式 */
.current-user-info {
  padding: 16px;
  background: #f8fafc;
  border-radius: 8px;
  border-left: 4px solid #007bff;
}

.user-info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
  font-size: 0.9rem;
}

.user-info-note {
  margin-top: 12px;
  padding: 8px;
  background: #fff3cd;
  border-radius: 6px;
  border-left: 3px solid #ffc107;
}

.user-info-note p {
  margin: 0;
  font-size: 0.85rem;
  color: #856404;
}

.error-state {
  padding: 16px;
  background: #f8d7da;
  border-radius: 8px;
  border-left: 4px solid #dc3545;
  color: #721c24;
}

.error-state p {
  margin: 0;
  font-weight: 500;
}

/* 主要樣式 */
.enrollment-page {
  font-family: "Microsoft JhengHei", sans-serif;
  background: #f5f7fa;
  line-height: 1.6;
  color: #333;
  max-width: 95vw;
  width: 100%;
  margin: 0 auto;
  padding: 20px;
  min-height: 100vh;
  box-sizing: border-box;
}

.course-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 25px;
  margin-bottom: 30px;
}

.course-card {
  background: white;
  border-radius: 15px;
  overflow: hidden;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
  cursor: pointer;
  position: relative;
}

.course-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
}

.course-card.selected {
  border: 3px solid #007bff;
  transform: translateY(-5px);
  box-shadow: 0 8px 25px rgba(0, 123, 255, 0.3);
}

.course-card.unavailable {
  opacity: 0.6;
  cursor: not-allowed;
}

.course-card.unavailable:hover {
  transform: none;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
}

.course-image {
  height: 180px;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 3rem;
  overflow: hidden;
  background: #f0f0f0;
}

.course-image-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

.course-icon-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.course-icon-fallback.general {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
}

.course-icon-fallback.advanced {
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
}

.course-status-overlay {
  position: absolute;
  top: 15px;
  right: 15px;
  padding: 5px 12px;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: bold;
  z-index: 2;
}

.status-available {
  background: rgba(40, 167, 69, 0.9);
  color: white;
}

.status-unavailable {
  background: rgba(220, 53, 69, 0.9);
  color: white;
}

.course-content {
  padding: 20px;
}

.course-title {
  font-size: 1.3rem;
  font-weight: bold;
  color: #333;
  margin-bottom: 8px;
}

.course-subtitle {
  color: #666;
  font-size: 0.9rem;
  margin-bottom: 15px;
}

.course-info {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 15px;
}

.info-item {
  display: flex;
  align-items: center;
  font-size: 0.85rem;
  color: #555;
}

.info-icon {
  margin-right: 6px;
  font-size: 1rem;
}

.course-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 15px;
  border-top: 1px solid #eee;
}

.course-price {
  font-size: 1.4rem;
  font-weight: bold;
  color: #007bff;
}

.course-actions {
  display: flex;
  gap: 8px;
}

/* 表單樣式 */
.form-group {
  margin-bottom: 16px;
}

.form-label {
  display: block;
  margin-bottom: 6px;
  font-weight: 600;
  color: #374151;
  font-size: 0.9rem;
}

.form-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
  margin-bottom: 20px;
}

.form-textarea {
  padding: 12px 16px;
  border: 1.5px solid #e5e7eb;
  border-radius: 8px;
  font-size: 1rem;
  outline: none;
  background: #f8fafc;
  color: #374151;
  transition: border 0.12s, box-shadow 0.12s;
  width: 100%;
  resize: vertical;
  font-family: inherit;
}

.form-textarea:focus {
  border-color: #3b82f6;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

/* 報名類型選擇 */
.registration-type-selector {
  display: flex;
  gap: 24px;
  margin-bottom: 24px;
  padding: 16px;
  background: #f8fafc;
  border-radius: 8px;
}

.radio-group {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-weight: 500;
}

.radio-group input[type="radio"] {
  width: 16px;
  height: 16px;
}

/* 課程科目 */
.course-subjects {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #e5e7eb;
}

.course-subjects h4 {
  margin-bottom: 12px;
  color: #374151;
  font-size: 1rem;
}

.subjects-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.subject-badge {
  background: #e0f2fe;
  color: #0369a1;
  padding: 4px 12px;
  border-radius: 16px;
  font-size: 0.8rem;
  font-weight: 500;
}

/* 已選擇課程資訊 */
.selected-course-info {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 15px;
  margin-top: 15px;
  font-size: 0.9rem;
}

/* 載入狀態 */
.loading-state {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* 區段底部 */
.section-footer {
  display: flex;
  justify-content: flex-end;
}

/* 表單操作按鈕 */
.form-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}

.action-group {
  display: flex;
  gap: 12px;
}

/* 彈窗內容 */
.modal-course-detail {
  max-width: 800px; 
  width: 90vw; 
  min-width: 600px; 
}

.detail-section {
  margin-bottom: 20px;
}

.detail-title {
  font-weight: bold;
  color: #333;
  margin-bottom: 8px;
  font-size: 1.1rem;
}

.detail-content {
  color: #555;
  line-height: 1.6;
}

.course-detail-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
  font-size: 0.9rem;
}

.subjects-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.subject-item {
  padding: 12px;
  background: #f8fafc;
  border-radius: 8px;
  border-left: 3px solid #007bff;
}

.subject-item strong {
  color: #374151;
  display: block;
  margin-bottom: 4px;
}

.subject-item p {
  color: #6b7280;
  font-size: 0.9rem;
  margin: 0;
}

.detail-image-section {
  margin-bottom: 20px;
}

.detail-course-image {
  width: 100%;
  max-height: 300px;
  object-fit: cover;
  border-radius: 8px;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .enrollment-page {
    padding: 20px;
  }

  .course-grid {
    grid-template-columns: 1fr;
  }

  .filter-toolbar {
    flex-direction: column;
    align-items: stretch;
  }
  
  .search-input-container {
    min-width: unset;
  }

  .course-info {
    grid-template-columns: 1fr;
  }

  .form-row {
    grid-template-columns: 1fr;
  }

  .selected-course-info,
  .course-detail-grid,
  .user-info-grid {
    grid-template-columns: 1fr;
  }

  .registration-type-selector {
    flex-direction: column;
    gap: 12px;
  }

  .form-actions {
    flex-direction: column;
    align-items: stretch;
  }

  .action-group {
    flex-direction: column;
  }
}

@media (max-width: 480px) {
  .enrollment-page {
    padding: 16px;
  }

  .course-actions {
    flex-direction: column;
    gap: 6px;
  }
}
</style>
