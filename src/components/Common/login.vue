<template>
<div style="min-height: 100vh; display: flex; align-items: center; justify-content: center; background: url('/src/assets/images/login.jpg') center/cover; position: relative;">
  <!-- 添加半透明遮罩層 -->
  <div style="position: absolute; inset: 0; background: rgba(0, 0, 0, 0.4);"></div>
<div style="
  background: rgba(255,255,255,0.85);
  border-radius: 24px;
  box-shadow: 0 8px 32px rgba(0,0,0,0.15);
  padding: 48px;
  width: 100%;
  max-width: 420px;
  margin: 20px;
  position: relative;
  z-index: 1;
  backdrop-filter: blur(8px);
">
  <div style="text-align: center; margin-bottom: 32px;">
    <h1 style="font-size: 28px; font-weight: 700; color: #118ab2; margin-bottom: 8px;">
      教務管理系統
    </h1>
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
        <div style="text-align: center; display: flex; justify-content: center; gap: 20px;">
          <a href="#" @click.prevent="showForgotPassword" style="color: #3b82f6; text-decoration: none; font-size: 14px;">
            忘記密碼？
          </a>
          <a href="#" @click.prevent="showVerifyEmail" style="color: #3b82f6; text-decoration: none; font-size: 14px;">
            驗證帳號
          </a>
          <!-- <router-link to="/login" style="color: #10b981; text-decoration: none; font-size: 14px;">
            Session 登入
          </router-link> -->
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

          <!-- ✅ 修改第三個按鈕：主任帳號 (取代測試帳號) -->
          <button 
            type="button"
            @click="fillDirectorAccount"
            :disabled="loading"
            style="
              display: flex;
              flex-direction: column;
              align-items: center;
              padding: 12px 8px;
              background: #fef3c7;
              border: 1px solid #fde68a;
              border-radius: 8px;
              color: #92400e;
              font-size: 12px;
              font-weight: 500;
              cursor: pointer;
              transition: all 0.2s;
              gap: 4px;
            "
            onmouseover="this.style.background='#fde68a'"
            onmouseout="this.style.background='#fef3c7'"
          >
            <span style="font-size: 16px;">👨‍💼</span>
            <span>主任</span>
          </button>
        </div>
      </div>

      <!-- JWT Token 顯示區域 -->
      <!-- <div v-if="currentToken" style="margin-top: 20px; padding: 12px; background: #f0f9ff; border: 1px solid #0ea5e9; border-radius: 8px;">
        <div style="font-size: 12px; color: #0369a1; margin-bottom: 8px;">當前 JWT Token:</div>
        <div style="font-size: 10px; color: #075985; word-break: break-all; font-family: monospace;">
          {{ currentToken.substring(0, 50) }}...
        </div>
        <div style="margin-top: 8px; display: flex; gap: 8px;">
          <button @click="testCurrentUser" style="padding: 4px 8px; font-size: 12px; background: #0ea5e9; color: white; border: none; border-radius: 4px; cursor: pointer;">
            測試 /me
          </button>
          <button @click="logout" style="padding: 4px 8px; font-size: 12px; background: #ef4444; color: white; border: none; border-radius: 4px; cursor: pointer;">
            登出
          </button>
        </div>
      </div> -->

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
import { API_BASE_URL } from '@/config/api' 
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

// 狀態管理
const loading = ref(false)
const forgotLoading = ref(false)
const verifyLoading = ref(false)
const showForgotModal = ref(false)
const showVerifyModal = ref(false)
const loginMessage = ref('')
const toastMessages = ref([])
const toastId = ref(0)
const currentToken = ref('')

// 表單驗證錯誤
const errors = reactive({
  account: '',
  password: ''
})

// 快速登入功能
const fillStudentAccount = () => {
  formData.account = 'chen02@email.com'
  formData.password = '20070208'
}

const fillTeacherAccount = () => {
  formData.account = 'chang06@email.com'
  formData.password = '19781010'
}

const fillDirectorAccount = () => {
  formData.account = 'wang01@email.com'
  formData.password = '19801125'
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

// JWT 登入處理
const handleLogin = async () => {
  if (!validateForm()) {
    return
  }
  
  loading.value = true
  loginMessage.value = ''
  
  try {
    // ✅ 使用動態 API 地址
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        account: formData.account,
        password: formData.password
      })
    })
    
    const result = await response.json()
    
    if (result.success) {
      loginMessage.value = result.message
      showToast('登入成功！', 'success')
      
      // ✅ 儲存完整的 JWT Token 資料
      const tokenData = {
        accessToken: result.accessToken,
        tokenType: result.tokenType,
        userId: result.userId,
        username: result.username,
        name: result.name?.replace(/\n/g, '').trim(), // ✅ 清理名稱中的換行符號
        email: result.email,
        role: result.role,
        roles: result.roles || [], // ✅ 儲存角色陣列
        permissions: result.permissions || [], // ✅ 儲存權限陣列
        loginTime: new Date().toISOString()
      }
      
      // 儲存到 localStorage
      localStorage.setItem('jwtToken', result.accessToken)
      localStorage.setItem('userInfo', JSON.stringify(tokenData))
      
      // ✅ 額外儲存權限和角色方便其他組件使用
      localStorage.setItem('userPermissions', JSON.stringify(result.permissions || []))
      localStorage.setItem('userRoles', JSON.stringify(result.roles || []))
      
      // 顯示當前 token (僅前50字符)
      currentToken.value = result.accessToken
      
      console.log('JWT 登入成功，完整用戶資訊:', tokenData)
      console.log('用戶權限:', result.permissions)
      console.log('用戶角色:', result.roles)
      
      // 儲存記住我設定
      if (formData.remember) {
        localStorage.setItem('rememberedAccount', formData.account)
      } else {
        localStorage.removeItem('rememberedAccount')
      }
      
      // ✅ 顯示更詳細的歡迎訊息
      // const cleanName = result.name?.replace(/\n/g, '').trim() || result.username
      // const roleText = result.roles?.length > 1 ? 
      //   `${result.role} (${result.roles.join(', ')})` : 
      //   result.role
      
      // showToast(`歡迎 ${cleanName} - ${roleText}`, 'success')
      
      const redirectPath = '/'
      
      // 延遲跳轉
      setTimeout(() => {
        router.push(redirectPath)
      }, 1500)
      
    } else {
      loginMessage.value = result.message || '登入失敗'
      
      const errorMessage = result.message || ''
      
      if (errorMessage.includes('驗證信箱')) {
        // 帳號需要驗證 - 只顯示原始訊息，不額外 toast
        console.log('帳號需要驗證:', errorMessage)
      } else if (errorMessage.includes('已停用')) {
        showToast('帳號狀態異常，請聯絡管理員', 'error')
      } else if (errorMessage.includes('密碼錯誤') || errorMessage.includes('帳號不存在')) {
        showToast('登入失敗，請檢查帳號密碼', 'error')
      } else {
        showToast(result.message || '登入失敗，請檢查帳號密碼', 'error')
      }
    }
    
  } catch (error) {
    console.error('JWT 登入錯誤:', error)
    loginMessage.value = '登入時發生錯誤，請稍後再試'
    showToast('網路錯誤，請稍後再試', 'error')
  } finally {
    loading.value = false
  }
}

// ✅ 改進測試當前用戶 API
const testCurrentUser = async () => {
  const token = localStorage.getItem('jwtToken')
  if (!token) {
    showToast('沒有 JWT Token', 'error')
    return
  }
  
  try {
    // ✅ 使用動態 API 地址
    const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
    
    if (response.ok) {
      const userInfo = await response.json()
      console.log('當前用戶資訊:', userInfo)
      
      // ✅ 顯示更詳細的用戶資訊
      const cleanName = userInfo.name?.replace(/\n/g, '').trim() || userInfo.username
      const permissionCount = userInfo.permissions?.length || 0
      const roleCount = userInfo.roles?.length || 0
      
      showToast(
        `API 測試成功：${cleanName} (${userInfo.role}) - ${permissionCount}個權限, ${roleCount}個角色`, 
        'success'
      )
    } else {
      showToast('Token 驗證失敗', 'error')
    }
  } catch (error) {
    console.error('測試用戶 API 錯誤:', error)
    showToast('API 測試失敗', 'error')
  }
}

// ✅ 改進登出功能
const logout = () => {
  localStorage.removeItem('jwtToken')
  localStorage.removeItem('userInfo')
  localStorage.removeItem('userPermissions') // ✅ 清除權限
  localStorage.removeItem('userRoles') // ✅ 清除角色
  currentToken.value = ''
  loginMessage.value = ''
  formData.account = ''
  formData.password = ''
  showToast('已登出', 'info')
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

const handleForgotPassword = async () => {
  if (!forgotData.identifier.trim()) {
    showToast('請輸入帳號或電子郵件', 'error')
    return
  }
  
  forgotLoading.value = true
  
  try {
    // 調用 API - 與 login.vue 一致
    const response = await requestPasswordReset({
      account: forgotData.identifier.trim()
    })
    
    if (response.success) {
      showToast('重設密碼連結已發送到您的信箱，請查收並點擊連結重設密碼。', 'success')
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
  
  // 檢查是否已有 JWT Token
  const existingToken = localStorage.getItem('jwtToken')
  if (existingToken) {
    currentToken.value = existingToken
    
    try {
      const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}')
      const cleanName = userInfo.name?.replace(/\n/g, '').trim() || userInfo.username || '用戶'
      const roleText = userInfo.roles?.length > 1 ? 
        `${userInfo.role} (${userInfo.roles.join(', ')})` : 
        userInfo.role || '未知角色'
      
      // loginMessage.value = `已登入：${cleanName} - ${roleText}`
      
      console.log('檢測到現有登入狀態:', userInfo)
      console.log('當前使用 API 地址:', API_BASE_URL) // ✅ 顯示當前使用的 API 地址
    } catch (error) {
      console.error('解析用戶資訊失敗:', error)
      loginMessage.value = '已登入但用戶資訊解析失敗'
    }
  }
  
  // 清除之前的登入訊息
  if (!existingToken) {
    loginMessage.value = ''
  }
  
  // ✅ 在控制台顯示當前環境信息
  console.log('JWT 登入頁面初始化')
  console.log('當前環境:', import.meta.env.DEV ? '開發環境' : '生產環境')
  console.log('API 基礎地址:', API_BASE_URL)
})
</script>