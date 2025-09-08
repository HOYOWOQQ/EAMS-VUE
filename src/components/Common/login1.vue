<template>
  <div style="min-height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
    <div style="background: white; border-radius: 16px; box-shadow: 0 20px 40px rgba(0,0,0,0.1); padding: 48px; width: 100%; max-width: 420px; margin: 20px;">
      <!-- 登入表單標題 -->
      <div style="text-align: center; margin-bottom: 32px;">
        <h1 style="font-size: 28px; font-weight: 700; color: #1e293b; margin-bottom: 8px;">
          教務管理系統
        </h1>
        <p style="color: #64748b; font-size: 16px;">
          請登入您的帳號
        </p>
      </div>

      <!-- 登入表單 -->
      <form @submit.prevent="handleLogin">
        <div style="margin-bottom: 24px;">
          <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #374151;">
            帳號
          </label>
          <BaseInput
            v-model="formData.account"
            placeholder="請輸入帳號"
            :disabled="loading"
            :state="errors.account ? 'error' : 'normal'"
            :message="errors.account"
          />
        </div>

        <div style="margin-bottom: 32px;">
          <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #374151;">
            密碼
          </label>
          <BaseInput
            v-model="formData.password"
            type="password"
            placeholder="請輸入密碼"
            :disabled="loading"
            :state="errors.password ? 'error' : 'normal'"
            :message="errors.password"
          />
        </div>

        <!-- 記住我選項 -->
        <div style="margin-bottom: 24px; display: flex; align-items: center; gap: 8px;">
          <input 
            id="remember" 
            v-model="formData.remember" 
            type="checkbox"
            style="width: 16px; height: 16px;"
          />
          <label for="remember" style="color: #64748b; font-size: 14px; cursor: pointer;">
            記住我的帳號
          </label>
        </div>

        <!-- 登入按鈕 -->
        <BaseButton
          type="submit"
          variant="primary"
          size="lg"
          :loading="loading"
          :disabled="!canSubmit"
          style="width: 100%; margin-bottom: 20px;"
        >
          {{ loading ? '登入中...' : '登入' }}
        </BaseButton>

    <!-- 輔助連結 -->
<div style="text-align: center; display: flex; justify-content: center; gap: 20px; margin-bottom: 16px;">
  <a href="#" @click.prevent="showForgotPassword" style="color: #3b82f6; text-decoration: none; font-size: 14px;">
    忘記密碼？
  </a>
  <a href="#" @click.prevent="showVerifyEmail" style="color: #3b82f6; text-decoration: none; font-size: 14px;">
    驗證帳號
  </a>
</div>

<!-- ✅ 新增：JWT 登入切換按鈕 -->
<div style="text-align: center; margin-bottom: 20px;">
  <BaseButton @click="goToJwtLogin" variant="secondary" size="sm" style="width: 100%;">
    <template #icon>
      <svg style="width: 16px; height: 16px;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
          d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 16.5H9v-1a2 2 0 00-2-2H5v-2a2 2 0 00-2-2V9a6 6 0 017.257-5.882A6 6 0 0115 7z" />
      </svg>
    </template>
    切換到 JWT Token 登入
  </BaseButton>
</div>
      </form>


      <!-- 快速登入按鈕 -->
      <div style="margin-top: 24px; padding: 16px; background: #f8fafc; border-radius: 12px; border: 2px dashed #cbd5e1;">
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;">
          <!-- 學生帳號 -->
          <button 
            type="button"
            @click="fillStudentAccount"
            :disabled="loading"
            style="
              display: flex;
              flex-direction: column;
              align-items: center;
              padding: 12px 8px;
              background: #dbeafe;
              border: 1px solid #bfdbfe;
              border-radius: 8px;
              color: #1e40af;
              font-size: 12px;
              font-weight: 500;
              cursor: pointer;
              transition: all 0.2s;
              gap: 4px;
            "
            onmouseover="this.style.background='#bfdbfe'"
            onmouseout="this.style.background='#dbeafe'"
          >
            <span style="font-size: 16px;">🎓</span>
            <span>學生</span>
          </button>

          <!-- 老師帳號 -->
          <button 
            type="button"
            @click="fillTeacherAccount"
            :disabled="loading"
            style="
              display: flex;
              flex-direction: column;
              align-items: center;
              padding: 12px 8px;
              background: #dcfce7;
              border: 1px solid #bbf7d0;
              border-radius: 8px;
              color: #166534;
              font-size: 12px;
              font-weight: 500;
              cursor: pointer;
              transition: all 0.2s;
              gap: 4px;
            "
            onmouseover="this.style.background='#bbf7d0'"
            onmouseout="this.style.background='#dcfce7'"
          >
            <span style="font-size: 16px;">👨‍🏫</span>
            <span>老師</span>
          </button>

          <!-- 主任帳號 -->
          <button 
            type="button"
            @click="fillDirectorAccount"
            :disabled="loading"
            style="
              display: flex;
              flex-direction: column;
              align-items: center;
              padding: 12px 8px;
              background: #fed7d7;
              border: 1px solid #fbb6ce;
              border-radius: 8px;
              color: #9f1239;
              font-size: 12px;
              font-weight: 500;
              cursor: pointer;
              transition: all 0.2s;
              gap: 4px;
            "
            onmouseover="this.style.background='#fbb6ce'"
            onmouseout="this.style.background='#fed7d7'"
          >
            <span style="font-size: 16px;">👔</span>
            <span>主任</span>
          </button>
        </div>
      </div>

      <!-- 登入提示訊息 -->
      <div v-if="loginMessage" style="margin-top: 20px; padding: 12px; border-radius: 8px; text-align: center; font-size: 14px;"
           :style="{
             background: loginMessage.includes('成功') ? '#dcfce7' : '#fef2f2',
             color: loginMessage.includes('成功') ? '#166534' : '#991b1b',
             border: `1px solid ${loginMessage.includes('成功') ? '#bbf7d0' : '#fecaca'}`
           }">
        {{ loginMessage }}
      </div>
    </div>

    <!-- Toast 訊息 -->
    <ToastHost :messages="toastMessages" @close="removeToast" />

    <!-- 忘記密碼彈窗 -->
    <BaseModal :open="showForgotModal" @close="closeForgotModal">
      <div style="min-width: 400px;">
        <h3 style="margin-bottom: 20px; font-size: 18px; font-weight: 600;">
          忘記密碼
        </h3>
        <p style="margin-bottom: 20px; color: #64748b; line-height: 1.5;">
          請輸入您的帳號或電子郵件，我們將發送重設密碼的連結給您。
        </p>
        
        <div style="margin-bottom: 24px;">
          <label style="display: block; margin-bottom: 8px; font-weight: 500;">
            帳號或電子郵件
          </label>
          <BaseInput
            v-model="forgotData.identifier"
            placeholder="請輸入帳號或電子郵件"
          />
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 12px;">
          <BaseButton @click="closeForgotModal" variant="secondary">
            取消
          </BaseButton>
          <BaseButton @click="handleForgotPassword" variant="primary" :loading="forgotLoading">
            發送重設連結
          </BaseButton>
        </div>
      </div>
    </BaseModal>

    <!-- 驗證帳號彈窗 -->
<BaseModal :open="showVerifyModal" @close="closeVerifyModal">
  <div style="min-width: 400px;">
    <h3 style="margin-bottom: 20px; font-size: 18px; font-weight: 600;">
      驗證帳號
    </h3>
    <p style="margin-bottom: 20px; color: #64748b; line-height: 1.5;">
      請輸入您的帳號，我們將發送驗證連結到您註冊的電子郵件。
    </p>
    
    <div style="margin-bottom: 24px;">
      <label style="display: block; margin-bottom: 8px; font-weight: 500;">
        帳號
      </label>
      <BaseInput
        v-model="verifyData.account"
        placeholder="請輸入帳號"
      />
    </div>

    <div style="display: flex; justify-content: flex-end; gap: 12px;">
      <BaseButton @click="closeVerifyModal" variant="secondary">
        取消
      </BaseButton>
      <BaseButton @click="handleVerifyEmail" variant="primary" :loading="verifyLoading">
        發送驗證連結
      </BaseButton>
    </div>
  </div>
</BaseModal>

  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import { requestPasswordReset } from '@/api/member/member.js'

const router = useRouter()

// 表單數據
const formData = reactive({
  account: '',
  password: '',
  remember: false
})

// 忘記密碼數據
const forgotData = reactive({
  identifier: ''
})

// 驗證帳號數據
const verifyData = reactive({
  account: ''
})

// 驗證帳號狀態
const verifyLoading = ref(false)
const showVerifyModal = ref(false)

// 狀態管理
const loading = ref(false)
const forgotLoading = ref(false)
const showForgotModal = ref(false)
const loginMessage = ref('')
const toastMessages = ref([])
const toastId = ref(0)

// 表單驗證錯誤
const errors = reactive({
  account: '',
  password: ''
})

// 快速登入功能
const fillStudentAccount = () => {
  formData.account = 'chen02@email.com'
  formData.password = '$10$T3ofcmqz7jMO8itjxDJnzuSjElR4RxKeOdhW.NOJ5EJkF.eHMc3E.'
}

const fillTeacherAccount = () => {
  formData.account = 'chang06@email.com'
  formData.password = '$2a$10$gEEf83dFagJ5VWCVSeT8ZuFXKIo1qp6s2j8Zr5nQTFAP3KENblI.S'
}

const fillDirectorAccount = () => {
  formData.account = 'wang01@email.com'
  formData.password = '$2a$10$qD/prbMG5XUbMY/xy9/Vzu5dTcH6Jsp/CekrHD0JCd7acEp5sxBWK'
}

// 計算屬性
const canSubmit = computed(() => {
  return formData.account.trim() && formData.password.trim() && !loading.value
})

// 表單驗證
const validateForm = () => {
  let isValid = true
  
  // 重置錯誤
  errors.account = ''
  errors.password = ''
  
  if (!formData.account.trim()) {
    errors.account = '請輸入帳號'
    isValid = false
  }
  
  if (!formData.password.trim()) {
    errors.password = '請輸入密碼'
    isValid = false
  } else if (formData.password.length < 6) {
    errors.password = '密碼至少需要6個字元'
    isValid = false
  }
  
  return isValid
}

// 登入處理
const handleLogin = async () => {
  if (!validateForm()) {
    return
  }
  
  loading.value = true
  loginMessage.value = ''
  
  try {
    const formDataToSend = new FormData()
    formDataToSend.append('account', formData.account)
    formDataToSend.append('password', formData.password)
    
    const response = await fetch('http://localhost:8080/EAMS/login', {
      method: 'POST',
      body: formDataToSend,
      credentials: 'include'
    })
    
    const result = await response.text()
    
    if (result === '登入成功') {
      loginMessage.value = result
      showToast('登入成功！正在獲取用戶資訊...', 'success')
      
      // 獲取用戶資訊
      try {
        console.log('=== 開始調用 profile API ===')
        const userInfoResponse = await fetch('http://localhost:8080/EAMS/api/member/profile', {
          method: 'GET',
          credentials: 'include'
        })
        
        if (userInfoResponse.ok) {
          const userInfo = await userInfoResponse.json()
          console.log('=== 後端返回的完整用戶資訊 ===')
          console.log('原始資料:', userInfo)
          
          // 正確提取會員基本資料
          const member = userInfo.member || {}
          const teacher = userInfo.teacher || {}
          const student = userInfo.student || {}
          
          console.log('member 資料:', member)
          console.log('teacher 資料:', teacher)  
          console.log('student 資料:', student)
          
          // 從正確的位置取得 position
          let position = ''
          
          if (member.role === 'teacher' && teacher.position) {
            position = teacher.position  // ← 從 teacher 物件中取得 position
            console.log('從 teacher.position 取得職位:', position)
          } else if (member.role === 'student') {
            position = '' // 學生沒有 position
          }
          
          // 構建 session 資料
          const userSession = {
            account: member.account || formData.account,
            name: member.name || '',
            role: member.role || '',
            position: position,
            id: member.id || '',
            grade: student.grade || null,
            loginTime: new Date().toISOString()

            
          }
          
          console.log('=== 最終構建的 session 資料 ===')
          console.log(userSession)
          
          // 儲存到 sessionStorage
          sessionStorage.setItem('userSession', JSON.stringify(userSession))
          
          // 立即驗證儲存結果
          const savedSession = JSON.parse(sessionStorage.getItem('userSession'))
          console.log('=== 驗證：從 sessionStorage 讀取的資料 ===')
          console.log('position:', savedSession.position)
          console.log('完整資料:', savedSession)
          
        } else {
          console.error('Profile API 調用失敗')
          console.error('狀態碼:', userInfoResponse.status)
          
          // 從登入 session 中取得 position
          try {
            // 嘗試從當前 session 取得 position
            const sessionCheckResponse = await fetch('http://localhost:8080/EAMS/api/session/info', {
              method: 'GET',
              credentials: 'include'
            })
            
            if (sessionCheckResponse.ok) {
              const sessionInfo = await sessionCheckResponse.json()
              console.log('從 session 取得的資訊:', sessionInfo)
              
              const userSession = {
                account: formData.account,
                name: sessionInfo.name || '',
                role: sessionInfo.role || 'teacher',
                position: sessionInfo.position || '主任', // 使用 session 中的 position
                id: sessionInfo.id || '',
                loginTime: new Date().toISOString()
              }
              
              sessionStorage.setItem('userSession', JSON.stringify(userSession))
              console.log('使用 session 資料:', userSession)
            } else {
              // 最後的備用方案
              const basicSession = {
                account: formData.account,
                name: '',
                role: 'teacher',
                position: '主任', // 預設為主任
                id: '',
                loginTime: new Date().toISOString()
              }
              sessionStorage.setItem('userSession', JSON.stringify(basicSession))
              console.log('使用預設資料:', basicSession)
            }
          } catch {
            // 最基本的備用方案
            const basicSession = {
              account: formData.account,
              name: '',
              role: 'teacher',
              position: '主任',
              id: '',
              loginTime: new Date().toISOString()
            }
            sessionStorage.setItem('userSession', JSON.stringify(basicSession))
          }
        }
        
      } catch (userInfoError) {
        console.error('=== 獲取用戶資訊發生錯誤 ===')
        console.error('錯誤詳情:', userInfoError)
        
        // 錯誤時的備用方案
        const basicSession = {
          account: formData.account,
          name: '',
          role: 'teacher',
          position: '主任',
          id: '',
          loginTime: new Date().toISOString()
        }
        sessionStorage.setItem('userSession', JSON.stringify(basicSession))
        console.log('錯誤備用方案:', basicSession)
      }
      
      // 儲存記住我設定
      if (formData.remember) {
        localStorage.setItem('rememberedAccount', formData.account)
      } else {
        localStorage.removeItem('rememberedAccount')
      }
      
      // 延遲跳轉
      setTimeout(() => {
        router.push('/')
      }, 1500)
      
    } else {
      // 處理登入失敗
      loginMessage.value = result
      
      if (result.includes('驗證信箱')) {
      } else if (result.includes('已停用')) {
        showToast('帳號狀態異常，請聯絡管理員', 'error')
      } else {
        showToast('登入失敗，請檢查帳號密碼', 'error')
      }
    }
    
  } catch (error) {
    console.error('登入錯誤:', error)
    loginMessage.value = '登入時發生錯誤，請稍後再試'
    showToast('錯誤，請稍後再試', 'error')
  } finally {
    loading.value = false
  }
}


// 忘記密碼處理
const showForgotPassword = () => {
  showForgotModal.value = true
  forgotData.identifier = ''
}


const closeForgotModal = () => {
  showForgotModal.value = false
  forgotData.identifier = ''
}

// 忘記密碼處理
const handleForgotPassword = async () => {
  if (!forgotData.identifier.trim()) {
    showToast('請輸入帳號或電子郵件', 'error')
    return
  }
  
  forgotLoading.value = true
  
  try {
    // 調用 API
    const response = await requestPasswordReset({
      account: forgotData.identifier.trim()
    })
    
    if (response.success) {
      showToast('重設密碼連結已發送到您的信箱！請查收並點擊連結重設密碼。', 'success')
      closeForgotModal()
    } else {
      showToast(response.message || '發送失敗，請稍後再試', 'error')
    }
    
  } catch (error) {
    console.error('忘記密碼錯誤:', error)
    const errorMessage = error.response?.data?.message || '發送失敗，請稍後再試'
    showToast(errorMessage, 'error')
  } finally {
    forgotLoading.value = false
  }
}

// Toast 訊息處理
const showToast = (message: string, type: string = 'info') => {
  const id = ++toastId.value
  toastMessages.value.push({
    id,
    text: message,
    type
  })
  setTimeout(() => removeToast(id), 3000)
}

const removeToast = (id: number) => {
  const index = toastMessages.value.findIndex(msg => msg.id === id)
  if (index > -1) {
    toastMessages.value.splice(index, 1)
  }
}

// 組件掛載時的處理
onMounted(() => {
  // 如果有記住的帳號，自動填入
  const rememberedAccount = localStorage.getItem('rememberedAccount')
  if (rememberedAccount) {
    formData.account = rememberedAccount
    formData.remember = true
  }
  
  // 清除之前的登入訊息
  loginMessage.value = ''
})

// 驗證帳號處理
const showVerifyEmail = () => {
  showVerifyModal.value = true
  verifyData.account = ''
}

const closeVerifyModal = () => {
  showVerifyModal.value = false
  verifyData.account = ''
}

const handleVerifyEmail = async () => {
  if (!verifyData.account.trim()) {
    showToast('請輸入帳號', 'error')
    return
  }
  
  verifyLoading.value = true
  
  try {
    const response = await fetch('http://localhost:8080/EAMS/api/member/verify-email/request', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        account: verifyData.account
      })
    })
    
    const result = await response.json()
    
    if (result.success) {
      showToast(result.message, 'success')
      closeVerifyModal()
    } else {
      showToast(result.message, 'error')
    }
    
  } catch (error) {
    console.error('驗證帳號錯誤:', error)
    showToast('發送失敗，請稍後再試', 'error')
  } finally {
    verifyLoading.value = false
  }
}

const goToJwtLogin = () => {
  router.push('/jwt-login')
}
</script>