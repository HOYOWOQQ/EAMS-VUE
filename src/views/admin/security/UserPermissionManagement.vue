<template>
  <div class="permission-management">
    <!-- 頁面標題 -->
    <PageTitleBar title="用戶權限管理" subtitle="管理系統用戶的角色分配與權限控制">
      <template #actions>
        <!-- <BaseButton @click="refreshData" :loading="isLoading" variant="ghost">
          🔄 重新整理
        </BaseButton> -->

      </template>
    </PageTitleBar>

    <!-- 系統統計 -->
    <div class="stats-section" v-if="statistics">
      <div class="stats-grid">
        <StatCard 
          :value="statistics.memberStatistics?.totalMembers || 0"
          label="總用戶數"
          color="blue"
        />
        <StatCard 
          :value="statistics.roleStatistics?.totalRoles || 0"
          label="總角色數"
          color="green"
        />
        <StatCard 
          :value="statistics.permissionStatistics?.totalPermissions || 0"
          label="總權限數"
          color="purple"
        />
        <StatCard 
          :value="statistics.expiringRoles || 0"
          label="即將過期角色"
          color="red"
        />
      </div>
    </div>

    <!-- 搜尋與篩選 -->
      <BaseSection>
        <div class="filters-section">
          <div class="filter-row">
            <div class="filter-controls">
              <div style="min-width: 200px; max-width: 300px;">
                <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">姓名搜尋</label>
                <BaseInput
                  v-model="searchQuery"
                  placeholder="搜尋用戶名稱或帳號..."
                  @input="debounceSearch"
                />
              </div>
              
              <div style="min-width: 120px;">
                <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">篩選角色</label>
                <BaseSelect
                  v-model="selectedRole"
                  :options="roleFilterOptions"
                  placeholder="請選擇"
                  @change="filterUsers"
                />
              </div>
              
              <div style="display: flex; align-items: end; padding-bottom: 2px;">
                <BaseButton @click="clearFilters" variant="secondary">↻ 清除</BaseButton>
              </div>
            </div>
            <BaseButton @click="openBatchAssignModal" variant="primary">
              批量分配角色
            </BaseButton>
          </div>
        </div>
      </BaseSection>

    <!-- 用戶列表 -->
    <BaseSection>
      <template #header>
        <h3>用戶列表 ({{ filteredUsers.length }})</h3>
      </template>

      <DataTable
        :columns="userColumns"
        :rows="paginatedUsers"
        :loading="isLoading"
        empty-message="沒有找到符合條件的用戶"
      >
        <!-- 用戶信息欄 -->
        <template #user="{ row }">
          <div class="user-info">
            <div class="user-avatar-container">
              <img 
                :src="getUserAvatarUrl(row.id)" 
                :alt="row.name"
                class="user-avatar-img"
                @error="handleAvatarError($event, row)"
              />
              <div class="user-avatar-fallback">{{ row.name?.charAt(0) || '?' }}</div>
            </div>
            <div class="user-details">
              <div class="user-name">{{ row.name }}</div>
              <div class="user-account">{{ row.account }}</div>
            </div>
          </div>
        </template>

        <!-- 狀態欄 -->
        <template #status="{ row }">
          <div class="status-badges">
            <span class="status-badge" :data-status="row.status ? 'active' : 'inactive'">
              {{ row.status ? '啟用' : '停用' }}
            </span>
            <span v-if="row.verified" class="verified-badge">✓ 已驗證</span>
          </div>
        </template>

        <!-- 角色欄 -->
        <template #roles="{ row }">
          <div class="roles-list">
            <span 
              v-for="role in row.roles?.slice(0, 2)" 
              :key="role.roleId"
              class="role-tag"
              :class="{ primary: role.isPrimary }"
            >
              {{ role.roleName }}
            </span>
            <span v-if="row.roles?.length > 2" class="role-more">
              +{{ row.roles.length - 2 }}
            </span>
          </div>
        </template>

        <!-- 權限數量欄 -->
        <template #permissions="{ row }">
          <span class="permission-count">{{ row.permissionCount || 0 }}</span>
        </template>

        <!-- 操作欄 -->
        <template #actions="{ row }">
          <div class="action-buttons">
            <!-- <BaseButton 
              size="sm" 
              variant="ghost"
              @click="viewUserPermissions(row.id)"
            >
              👁️ 查看
            </BaseButton> -->
            <BaseButton 
              size="sm" 
              variant="secondary"
              @click="manageUserRoles(row.id)"
            >
              ⚙️ 管理權限
            </BaseButton>
          </div>
        </template>
      </DataTable>

      <!-- 分頁 -->
      <Pagination
        v-if="filteredUsers.length > pagination.pageSize"  
        v-model:page="pagination.page"  
        :page-size="pagination.pageSize"
        :total="filteredUsers.length"  
        @update:page="changePage"
      />
    </BaseSection>

    <!-- 用戶權限詳情模態框 -->
    <BaseModal 
      :open="showUserModal" 
      :title="`${selectedUser?.name} 的權限詳情`"
      @close="closeUserModal"
    >
      <div v-if="selectedUser" class="user-permission-details">
        <!-- 用戶基本信息 -->
        <div class="user-info-section">
          <h4>基本資訊</h4>
          <div class="user-header">
            <div class="user-avatar-large-container">
              <img 
                :src="getUserAvatarUrl(selectedUser.id)" 
                :alt="selectedUser.name"
                class="user-avatar-large"
                @error="handleAvatarError($event, selectedUser)"
              />
              <div class="user-avatar-large-fallback">{{ selectedUser.name?.charAt(0) || '?' }}</div>
            </div>
            <div class="user-basic-info">
              <h3 class="user-display-name">{{ selectedUser.name }}</h3>
              <p class="user-display-account">@{{ selectedUser.account }}</p>
            </div>
          </div>
          <div class="info-grid">
            <div class="info-item">
              <label>帳號</label>
              <span>{{ selectedUser.account }}</span>
            </div>
            <div class="info-item">
              <label>姓名</label>
              <span>{{ selectedUser.name }}</span>
            </div>
            <div class="info-item">
              <label>Email</label>
              <span>{{ selectedUser.email }}</span>
            </div>
            <!-- <div class="info-item">
              <label>電話</label>
              <span>{{ selectedUser.phone || '-' }}</span>
            </div> -->
            <div class="info-item">
              <label>狀態</label>
              <span class="status-badge" :data-status="selectedUser.status ? 'active' : 'inactive'">
                {{ selectedUser.status ? '啟用' : '停用' }}
              </span>
            </div>
            <div class="info-item">
              <label>驗證狀態</label>
              <span class="verified-badge" v-if="selectedUser.verified">✓ 已驗證</span>
              <span v-else class="unverified-badge">✗ 未驗證</span>
            </div>
          </div>
        </div>

        <!-- 角色列表 -->
        <div class="roles-section">
          <h4>已分配角色 ({{ userRoles.length }})</h4>
          <div class="roles-grid" v-if="userRoles.length > 0">
            <div 
              v-for="role in userRoles" 
              :key="role.memberRoleId"
              class="role-card"
            >
              <div class="role-header">
                <span class="role-name">{{ role.roleName }}</span>
                <div class="role-badges">
                  <span v-if="role.isPrimary" class="primary-badge">主要</span>
                  <span v-if="!role.isActive" class="inactive-badge">停用</span>
                </div>
                <button 
                  class="remove-role-btn"
                  @click="removeUserRole(selectedUser.id, role.memberRoleId)"
                  title="移除角色"
                >
                  ✕
                </button>
              </div>
              <div class="role-details">
                <div v-if="role.description" class="role-desc">{{ role.description }}</div>
                <div class="role-meta">
                  <div>分配時間: {{ formatDate(role.assignedAt) }}</div>
                  <div v-if="role.expiresAt">過期時間: {{ formatDate(role.expiresAt) }}</div>
                </div>
                <div v-if="role.conditions" class="role-conditions">
                  <strong>條件限制:</strong> {{ role.conditions }}
                </div>
                <div v-if="role.notes" class="role-notes">
                  <strong>備註:</strong> {{ role.notes }}
                </div>
              </div>
            </div>
          </div>
          <div v-else class="empty-roles">
            <p>該用戶尚未分配任何角色</p>
          </div>
        </div>

        <!-- 權限列表 -->
        <div class="permissions-section">
          <h4>實際權限 ({{ userPermissions.length }})</h4>
          <div class="permissions-grid" v-if="userPermissions.length > 0">
            <div 
              v-for="permission in userPermissions" 
              :key="permission"
              class="permission-item"
            >
              {{ permission }}
            </div>
          </div>
          <div v-else class="empty-permissions">
            <p>該用戶沒有任何權限</p>
          </div>
        </div>
      </div>

      <template #footer>
        <BaseButton @click="openAssignRoleModal" variant="primary">
          分配角色
        </BaseButton>
        <BaseButton @click="closeUserModal" variant="ghost">
          關閉
        </BaseButton>
      </template>
    </BaseModal>

    <!-- 分配角色模態框 -->
      <BaseModal 
        :open="showAssignRoleModal" 
        title="分配角色"
        @close="closeAssignRoleModal"
        class="assign-role-modal"
      >
      <div class="assign-role-form">
        <div class="form-group">
          <label>選擇角色 <span class="required">*</span></label>
          <BaseSelect
            v-model="assignForm.roleId"
            :options="availableRoleOptions"
            placeholder="請選擇要分配的角色"
          />
        </div>
        
        <div class="form-group">
          <label>過期時間 (可選)</label>
          <BaseInput
            v-model="assignForm.expiresAt"
            type="datetime-local"
            placeholder="留空表示永久有效"
          />
        </div>

        <div class="form-group">
          <label>條件限制 (可選)</label>
          <textarea 
            v-model="assignForm.conditions"
            class="form-textarea"
            placeholder="設置角色的使用條件或限制..."
            rows="2"
          />
        </div>
        
        <div class="form-group checkbox-group">
          <label>
            <input 
              type="checkbox" 
              v-model="assignForm.isPrimary"
            />
            設為主要角色
          </label>
        </div>
        
        <div class="form-group">
          <label>備註 (可選)</label>
          <textarea 
            v-model="assignForm.notes"
            class="form-textarea"
            placeholder="分配角色的原因或說明..."
            rows="3"
          />
        </div>
      </div>

      <template #footer>
        <BaseButton 
          @click="assignRole" 
          :loading="assignLoading"
          :disabled="!assignForm.roleId"
          variant="primary"
        >
          確定分配
        </BaseButton>
        <BaseButton @click="closeAssignRoleModal" variant="ghost">
          取消
        </BaseButton>
      </template>
    </BaseModal>

    <!-- 批量分配角色模態框 -->
<BaseModal 
  :open="showBatchAssignModal" 
  title="批量分配角色"
  @close="closeBatchAssignModal"
>
  <div class="batch-assign-form">
    <div class="batch-assign-layout">
      <!-- 左側：選擇用戶 -->
      <div class="batch-user-section">
        <div class="form-group">
          <label>選擇用戶 <span class="required">*</span></label>
          <div class="user-selection">
            <div class="select-all-controls">
              <label>
                <input 
                  type="checkbox"
                  :checked="isAllSelected"
                  @change="toggleSelectAll"
                />
                全選
              </label>
              <span class="selected-count">
                已選擇 {{ selectedUserIds.length }} 個用戶
              </span>
            </div>
            <div class="user-checkbox-list">
              <label 
                v-for="user in allUsers" 
                :key="user.id"
                class="user-checkbox"
              >
                <input 
                  type="checkbox"
                  :value="user.id"
                  v-model="selectedUserIds"
                />
                <div class="checkbox-user-info">
                  <div class="user-avatar-small-container">
                    <img 
                      :src="getUserAvatarUrl(user.id)" 
                      :alt="user.name"
                      class="user-avatar-small"
                      @error="handleAvatarError($event, user)"
                    />
                    <div class="user-avatar-small-fallback">{{ user.name?.charAt(0) || '?' }}</div>
                  </div>
                  <div class="user-info">
                    <span class="user-name">{{ user.name }}</span>
                    <span class="user-account">{{ user.account }}</span>
                  </div>
                </div>
              </label>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 右側：其他表單控件 -->
      <div class="batch-form-section">
        <div class="form-group">
          <label>選擇角色 <span class="required">*</span></label>
          <BaseSelect
            v-model="batchAssignForm.roleId"
            :options="availableRoleOptions"
            placeholder="請選擇要批量分配的角色"
          />
        </div>
        
        <div class="form-group">
          <label>過期時間 (可選)</label>
          <BaseInput
            v-model="batchAssignForm.expiresAt"
            type="datetime-local"
            placeholder="留空表示永久有效"
          />
        </div>

        <div class="form-group">
          <label>條件限制 (可選)</label>
          <textarea 
            v-model="batchAssignForm.conditions"
            class="form-textarea"
            placeholder="設置角色的使用條件或限制..."
            rows="3"
          />
        </div>
        
        <div class="form-group">
          <label>備註 (可選)</label>
          <textarea 
            v-model="batchAssignForm.notes"
            class="form-textarea"
            placeholder="批量分配的原因或說明..."
            rows="3"
          />
        </div>
      </div>
    </div>
  </div>

  <template #footer>
    <BaseButton 
      @click="batchAssignRole" 
      :loading="batchAssignLoading"
      :disabled="selectedUserIds.length === 0 || !batchAssignForm.roleId"
      variant="primary"
    >
      批量分配 ({{ selectedUserIds.length }})
    </BaseButton>
    <BaseButton @click="closeBatchAssignModal" variant="ghost">
      取消
    </BaseButton>
  </template>
</BaseModal>

    <!-- Toast 通知 -->
    <ToastHost :messages="toastMessages" @close="removeToast" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted,onUnmounted, watch } from 'vue'
import PageTitleBar from '@/components/base/PageTitleBar.vue'       
import BaseButton from '@/components/base/BaseButton.vue'           
import BaseInput from '@/components/base/BaseInput.vue'              
import BaseSelect from '@/components/base/BaseSelect.vue'            
import BaseModal from '@/components/base/BaseModal.vue'              
import BaseSection from '@/components/base/BaseSection.vue'          
import DataTable from '@/components/base/DataTable.vue'              
import Pagination from '@/components/base/Pagination.vue'            
import ToastHost from '@/components/base/ToastHost.vue'              
import StatCard from '@/components/UI/StatCard.vue'  
import { API_BASE_URL } from '@/config/api' // ✅ 新增導入

import defaultAvatarImg from '@/assets/images/default-avatar.jpg'

// 添加型別定義
interface Member {
  id: number
  name: string
  account: string
  email: string
  phone?: string
  status: boolean
  verified: boolean
  roles?: any[]
  permissionCount?: number
}

interface Role {
  id: number
  roleName: string
  roleCode: string
  description?: string
}

interface MemberRole {
  memberRoleId: number
  roleName: string
  description?: string
  isPrimary: boolean
  isActive: boolean
  assignedAt: string
  expiresAt?: string
  conditions?: string
  notes?: string
}

interface ToastMessage {
  id: number
  text: string
  type: 'info' | 'success' | 'warn' | 'error'
}

// ===== 修改 API 配置 =====
// const API_BASE = 'http://localhost:8080/EAMS' // ❌ 移除硬編碼

// ===== 響應式數據（保持不變）=====
const isLoading = ref(false)
const allUsers = ref<Member[]>([])
const filteredUsers = ref<Member[]>([])
const allRoles = ref<Role[]>([])
const statistics = ref<any>(null)

// 搜尋與篩選
const searchQuery = ref('')
const selectedRole = ref('')
let searchTimeout: number | null = null

// 分頁
const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

// 模態框狀態
const showUserModal = ref(false)
const showAssignRoleModal = ref(false)
const showBatchAssignModal = ref(false)

// 選中的用戶數據
const selectedUser = ref<Member | null>(null)
const userRoles = ref<MemberRole[]>([])
const userPermissions = ref<string[]>([])

// 分配角色表單
const assignForm = reactive({
  roleId: '',
  expiresAt: '',
  conditions: '',
  isPrimary: false,
  notes: ''
})
const assignLoading = ref(false)

// 批量分配表單
const batchAssignForm = reactive({
  roleId: '',
  expiresAt: '',
  conditions: '',
  notes: ''
})
const selectedUserIds = ref<number[]>([])
const batchAssignLoading = ref(false)

// Toast 通知
const toastMessages = ref<ToastMessage[]>([])
let toastIdCounter = 1

// ===== 計算屬性（保持不變）=====
const userColumns = [
  { key: 'user', label: '用戶' },
  { key: 'status', label: '狀態' },
  { key: 'roles', label: '角色' },
  { key: 'permissions', label: '權限數' },
  { key: 'actions', label: '操作' }
]

const roleFilterOptions = computed(() => [
  { label: '全部角色', value: '' },
  ...allRoles.value.map(role => ({
    label: role.roleName,
    value: role.roleCode
  }))
])


const availableRoleOptions = computed(() => {
  console.log('🔍 計算角色選項:', allRoles.value.length, '個角色')
  
  return allRoles.value
    // .filter(role => role.isActive)  // ⭐ 註解掉這行，因為後端沒有 isActive 屬性
    .map(role => ({
      label: `${role.roleName}${role.description ? ` (${role.description})` : ''}`,
      value: role.id.toString()
    }))
})

const isAllSelected = computed(() => 
  selectedUserIds.value.length === allUsers.value.length && allUsers.value.length > 0
)

// ===== ⭐ 修改後的 API 方法（加上 credentials: 'include'）=====
const api = {
  async getUsers(search?: string, role?: string) {
    const params = new URLSearchParams()
    if (search) params.append('search', search)
    if (role) params.append('role', role)
    
    const token = localStorage.getItem('jwtToken')
    const response = await fetch(`${API_BASE_URL}/api/admin/user-permissions/users?${params}`, { // ✅ 改這裡
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    })
    if (!response.ok) throw new Error('獲取用戶列表失敗')
    const data = await response.json()
    console.log('📦 用戶列表原始資料:', data)
    return data
  },

  async getUserPermissions(userId: number) {
    const token = localStorage.getItem('jwtToken')
    const response = await fetch(`${API_BASE_URL}/api/admin/user-permissions/user/${userId}`, { // ✅ 改這裡
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    })
    if (!response.ok) throw new Error('獲取用戶權限失敗')
    return response.json()
  },

  async getAllRoles() {
    const token = localStorage.getItem('jwtToken')
    const response = await fetch(`${API_BASE_URL}/api/admin/user-permissions/roles`, { // ✅ 改這裡
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    })
    if (!response.ok) throw new Error('獲取角色列表失敗')
    const data = await response.json()
    console.log('📦 角色列表原始資料:', data)  
    return data
  },

  async assignRole(userId: number, data: any) {
    const token = localStorage.getItem('jwtToken')
    const response = await fetch(`${API_BASE_URL}/api/admin/user-permissions/user/${userId}/assign-role`, { // ✅ 改這裡
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(data)
    })
    if (!response.ok) throw new Error('分配角色失敗')
    return response.json()
  },

  async removeRole(userId: number, memberRoleId: number) {
    const token = localStorage.getItem('jwtToken')
    const response = await fetch(`${API_BASE_URL}/api/admin/user-permissions/user/${userId}/role/${memberRoleId}`, { // ✅ 改這裡
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    })
    if (!response.ok) throw new Error('移除角色失敗')
    return response.json()
  },

  async batchAssignRole(data: any) {
    const token = localStorage.getItem('jwtToken')
    const response = await fetch(`${API_BASE_URL}/api/admin/user-permissions/batch-assign-role`, { // ✅ 改這裡
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(data)
    })
    if (!response.ok) throw new Error('批量分配角色失敗')
    return response.json()
  },

  async getStatistics() {
    const token = localStorage.getItem('jwtToken')
    const response = await fetch(`${API_BASE_URL}/api/admin/user-permissions/statistics`, { // ✅ 改這裡
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    })
    if (!response.ok) throw new Error('獲取統計信息失敗')
    return response.json()
  }
}

const paginatedUsers = computed(() => {
  const start = (pagination.page - 1) * pagination.pageSize
  const end = start + pagination.pageSize
  return filteredUsers.value.slice(start, end)
})

// ===== 主要方法（保持不變）=====
async function loadUsers(search?: string, role?: string) {
  try {
    isLoading.value = true
    const result = await api.getUsers(search, role)
    allUsers.value = result.users || []
    filteredUsers.value = allUsers.value
    pagination.total = filteredUsers.value.length  // ⭐ 設定總數為篩選後的資料數量
    pagination.page = 1  // ⭐ 重置到第一頁

    preloadUserAvatars(allUsers.value)

  } catch (error) {
    showToast('載入用戶列表失敗', 'error')
    console.error('Load users error:', error)
  } finally {
    isLoading.value = false
  }
}

async function loadRoles() {
  try {
    const roles = await api.getAllRoles()
    allRoles.value = roles
    console.log('📦 角色列表:', allRoles.value)  // ⭐ 日誌輸出角色列表
  } catch (error) {
    showToast('載入角色列表失敗', 'error')
    console.error('Load roles error:', error)
  }
}

async function loadStatistics() {
  try {
    const stats = await api.getStatistics()
    statistics.value = stats
  } catch (error) {
    console.error('Load statistics error:', error)
  }
}

async function viewUserPermissions(userId: number) {
  try {
    isLoading.value = true
    const result = await api.getUserPermissions(userId)
    console.log('📦 用戶權限詳情:', result)  // ⭐ 日誌輸出用戶權限詳情
    selectedUser.value = result.userInfo
    userRoles.value = result.roles || []
    userPermissions.value = result.permissions || []
    showUserModal.value = true
  } catch (error) {
    showToast('載入用戶權限失敗', 'error')
    console.error('Load user permissions error:', error)
  } finally {
    isLoading.value = false
  }
}

function manageUserRoles(userId: number) {
  viewUserPermissions(userId)
}

function openAssignRoleModal() {
  Object.assign(assignForm, {
    roleId: '',
    expiresAt: '',
    conditions: '',
    isPrimary: false,
    notes: ''
  })
  showAssignRoleModal.value = true
}

async function assignRole() {
  if (!selectedUser.value || !assignForm.roleId) {
    showToast('請選擇要分配的角色', 'warn')
    return
  }
  
  try {
    assignLoading.value = true
    const data = {
      roleId: parseInt(assignForm.roleId),
      expiresAt: assignForm.expiresAt || null,
      conditions: assignForm.conditions || null,
      isPrimary: assignForm.isPrimary,
      notes: assignForm.notes || null
    }
    
    const result = await api.assignRole(selectedUser.value.id, data)
    
    if (result.success) {
      showToast('角色分配成功', 'success')
      showAssignRoleModal.value = false
      // 重新載入用戶權限
      await viewUserPermissions(selectedUser.value.id)
      // 新增：刷新整個用戶列表和統計數據
      await refreshData()
    } else {
      showToast(result.message || '分配角色失敗', 'error')
    }
  } catch (error) {
    showToast('分配角色失敗', 'error')
    console.error('Assign role error:', error)
  } finally {
    assignLoading.value = false
  }
}

async function removeUserRole(userId: number, memberRoleId: number) {
  if (!confirm('確定要移除這個角色嗎？')) return
  
  try {
    const result = await api.removeRole(userId, memberRoleId)
    
    if (result.success) {
  showToast('角色移除成功', 'success')
  // 重新載入用戶權限
  await viewUserPermissions(userId)
  // 新增：刷新整個用戶列表和統計數據
  await refreshData()
} else {
  showToast(result.message || '移除角色失敗', 'error')
}
  } catch (error) {
    showToast('移除角色失敗', 'error')
    console.error('Remove role error:', error)
  }
}

function openBatchAssignModal() {
  Object.assign(batchAssignForm, {
    roleId: '',
    expiresAt: '',
    conditions: '',
    notes: ''
  })
  selectedUserIds.value = []
  showBatchAssignModal.value = true
}

async function batchAssignRole() {
  if (selectedUserIds.value.length === 0 || !batchAssignForm.roleId) {
    showToast('請選擇用戶和角色', 'warn')
    return
  }
  
  const roleId = parseInt(batchAssignForm.roleId)
  
  // 過濾掉已經擁有該角色的用戶
  const validUserIds = selectedUserIds.value.filter(userId => {
    const user = allUsers.value.find(u => u.id === userId)
    // 檢查用戶是否已經擁有該角色
    const hasRole = user?.roles?.some(role => role.roleId === roleId)
    return !hasRole
  })
  
  // 如果沒有可分配的用戶
  if (validUserIds.length === 0) {
    showToast('所選用戶都已擁有該角色', 'warn')
    return
  }
  
  // 如果有部分用戶被跳過，給出提示
  const skippedCount = selectedUserIds.value.length - validUserIds.length
  if (skippedCount > 0) {
    showToast(`跳過 ${skippedCount} 個已擁有該角色的用戶`, 'info')
  }
  
  try {
    batchAssignLoading.value = true
    const data = {
      userIds: validUserIds, // 使用過濾後的用戶ID列表
      roleId: roleId,
      expiresAt: batchAssignForm.expiresAt || null,
      conditions: batchAssignForm.conditions || null,
      notes: batchAssignForm.notes || null
    }
    
    console.log('批量分配數據:', {
      原始選擇: selectedUserIds.value.length,
      實際分配: validUserIds.length,
      跳過數量: skippedCount,
      角色ID: roleId
    })
    
    const result = await api.batchAssignRole(data)
    
    if (result.success) {
      let message = `批量分配完成：成功 ${result.successCount} 個`
      if (result.errorCount > 0) {
        message += `，失敗 ${result.errorCount} 個`
      }
      if (skippedCount > 0) {
        message += `，跳過 ${skippedCount} 個`
      }
      
      showToast(message, result.errorCount > 0 ? 'warn' : 'success')
      
      if (result.errors && result.errors.length > 0) {
        console.warn('批量分配錯誤：', result.errors)
      }
      
      showBatchAssignModal.value = false
      await refreshData()
    } else {
      showToast(result.message || '批量分配失敗', 'error')
    }
  } catch (error) {
    console.error('批量分配異常:', error)
    showToast('批量分配失敗', 'error')
  } finally {
    batchAssignLoading.value = false
  }
}

// ===== 其餘方法保持不變 =====
function debounceSearch() {
  if (searchTimeout) {
    clearTimeout(searchTimeout)
  }
  searchTimeout = setTimeout(() => {
    loadUsers(searchQuery.value, selectedRole.value)
  }, 500)
}

function filterUsers() {
  loadUsers(searchQuery.value, selectedRole.value)
}

function clearFilters() {
  searchQuery.value = ''
  selectedRole.value = ''
  loadUsers()
}

function changePage(page: number) {
  pagination.page = page
}

function toggleSelectAll() {
  if (isAllSelected.value) {
    selectedUserIds.value = []
  } else {
    selectedUserIds.value = allUsers.value.map(user => user.id)
  }
}

function closeUserModal() {
  showUserModal.value = false
  selectedUser.value = null
  userRoles.value = []
  userPermissions.value = []
}

function closeAssignRoleModal() {
  showAssignRoleModal.value = false
}

function closeBatchAssignModal() {
  showBatchAssignModal.value = false
  selectedUserIds.value = []
}

function formatDate(dateStr: string): string {
  if (!dateStr) return '-'
  try {
    return new Date(dateStr).toLocaleString('zh-TW')
  } catch {
    return dateStr
  }
}

function showToast(text: string, type: ToastMessage['type'] = 'info') {
  const toast: ToastMessage = {
    id: toastIdCounter++,
    text,
    type
  }
  toastMessages.value.push(toast)
  
  setTimeout(() => {
    removeToast(toast.id)
  }, 3000)
}

function removeToast(id: number) {
  const index = toastMessages.value.findIndex(msg => msg.id === id)
  if (index > -1) {
    toastMessages.value.splice(index, 1)
  }
}

async function refreshData() {
  await Promise.all([
    loadUsers(),
    loadRoles(),
    loadStatistics()
  ])
}

onMounted(async () => {
  await refreshData()
  window.addEventListener('avatar-updated', (event) => {
    if (event.detail && event.detail.userId) {
      handleUserAvatarUpdate(event.detail.userId)
    }
  })
})

watch([searchQuery, selectedRole], () => {
  debounceSearch()
})

// 新增：頭像相關函數
const getUserAvatarUrl = (userId) => {
  if (!userId) return null
  return `${API_BASE_URL}/api/member/avatar?id=${userId}&v=${Date.now()}`
}

// 新增：頭像載入錯誤處理
const handleAvatarError = (event, user) => {
  const img = event.target
  img.src = defaultAvatarImg
  
  console.log(`用戶 ${user?.name || '未知'} (ID: ${user?.id || '未知'}) 頭像載入失敗，使用預設頭像`)
}

// 新增：用戶頭像更新處理
const handleUserAvatarUpdate = (userId) => {
  const avatarImages = document.querySelectorAll(`img[src*="id=${userId}"]`)
  avatarImages.forEach(img => {
    const newUrl = getUserAvatarUrl(userId)
    img.src = newUrl
    img.style.display = 'block'
    
    const container = img.parentElement
    const fallback = container.querySelector('.user-avatar-fallback, .user-avatar-large-fallback, .user-avatar-small-fallback')
    if (fallback) {
      fallback.style.display = 'none'
    }
  })
}

// 新增：預加載頭像
const preloadUserAvatars = (users) => {
  users.forEach(user => {
    if (user.id) {
      const img = new Image()
      img.src = getUserAvatarUrl(user.id)
    }
  })
}

onUnmounted(() => {
  window.removeEventListener('avatar-updated', handleUserAvatarUpdate)
})

</script>



<style scoped>
.permission-management {
  max-width: 1400px;
  margin: 0 auto;
  padding: 20px;
  background: #f8fafc;
  min-height: 100vh;
}

/* 統計區域 */
.stats-section {
  margin-bottom: 24px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

/* 搜尋篩選區域 */
.filters-section {
  margin-bottom: 16px;
}

.filter-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
  flex-wrap: wrap;
}

.filter-controls {
  display: flex;
  gap: 20px;
  align-items: end;
  flex-wrap: wrap;
}

.filter-controls > * {
  min-width: 200px;
}

/* 用戶資訊顯示 */
.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

/* .user-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #3b82f6;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 16px;
} */

.user-details {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.user-name {
  font-weight: 600;
  color: #1f2937;
}

.user-account {
  font-size: 12px;
  color: #6b7280;
}

/* 狀態標籤 */
.status-badges {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.status-badge {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}

.status-badge[data-status="active"] {
  background: #dcfce7;
  color: #166534;
}

.status-badge[data-status="inactive"] {
  background: #fee2e2;
  color: #991b1b;
}

.verified-badge {
  background: #dbeafe;
  color: #1e40af;
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 11px;
  font-weight: 500;
}

.unverified-badge {
  background: #fef3c7;
  color: #92400e;
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 11px;
  font-weight: 500;
}

/* 角色標籤 */
.roles-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.role-tag {
  background: #f1f5f9;
  color: #475569;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}

.role-tag.primary {
  background: #dbeafe;
  color: #1e40af;
}

.role-more {
  background: #e5e7eb;
  color: #6b7280;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
}

/* 權限數量 */
.permission-count {
  background: #f3f4f6;
  color: #374151;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
}

/* 操作按鈕 */
.action-buttons {
  display: flex;
  gap: 8px;
}

/* 用戶權限詳情模態框 */
.user-permission-details {
  max-height: 70vh;
  overflow-y: auto;
}

.user-info-section,
.roles-section,
.permissions-section {
  margin-bottom: 24px;
}

.user-info-section h4,
.roles-section h4,
.permissions-section h4 {
  margin: 0 0 16px 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
  border-bottom: 2px solid #e5e7eb;
  padding-bottom: 8px;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 12px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-item label {
  font-size: 12px;
  font-weight: 500;
  color: #6b7280;
  text-transform: uppercase;
}

.info-item span {
  font-size: 14px;
  color: #374151;
}

/* 角色卡片 */
.roles-grid {
  display: grid;
  gap: 16px;
}

.role-card {
  background: #f8fafc;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 16px;
}

.role-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.role-name {
  font-weight: 600;
  color: #1f2937;
}

.role-badges {
  display: flex;
  gap: 8px;
}

.primary-badge {
  background: #dbeafe;
  color: #1e40af;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
}

.inactive-badge {
  background: #fee2e2;
  color: #991b1b;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
}

.remove-role-btn {
  background: #fee2e2;
  color: #dc2626;
  border: none;
  border-radius: 50%;
  width: 24px;
  height: 24px;
  cursor: pointer;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.remove-role-btn:hover {
  background: #fca5a5;
}

.role-details {
  font-size: 14px;
  color: #6b7280;
}

.role-desc {
  margin-bottom: 8px;
  font-style: italic;
}

.role-meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 8px;
}

.role-conditions,
.role-notes {
  margin-top: 8px;
  padding: 8px;
  background: white;
  border-radius: 4px;
  font-size: 13px;
}

/* 權限網格 */
.permissions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 8px;
}

.permission-item {
  background: #f1f5f9;
  padding: 8px 12px;
  border-radius: 4px;
  font-size: 13px;
  color: #475569;
}

/* 空狀態 */
.empty-roles,
.empty-permissions {
  text-align: center;
  padding: 40px 20px;
  color: #6b7280;
  background: #f9fafb;
  border-radius: 8px;
}

/* 表單樣式 */
.assign-role-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
  max-width: 650px;    /* 限制表單最大寬度 */
  margin: 0 auto;      /* 置中顯示 */
}

.batch-assign-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group label {
  font-weight: 500;
  color: #374151;
  font-size: 14px;
}

.required {
  color: #dc2626;
}

.form-textarea {
  padding: 12px;
  border: 1.5px solid #e5e7eb;
  border-radius: 8px;
  font-size: 14px;
  outline: none;
  background: #f8fafc;
  color: #374151;
  transition: border 0.12s, box-shadow 0.12s;
  font-family: inherit;
  resize: vertical;
}

.form-textarea:focus {
  border-color: #3b82f6;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.checkbox-group label {
  flex-direction: row;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.checkbox-group input[type="checkbox"] {
  margin: 0;
}

/* 用戶選擇 */
.user-selection {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 16px;
  background: #f8fafc;
}

.select-all-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e5e7eb;
}

.selected-count {
  font-size: 14px;
  color: #6b7280;
}

.user-checkbox-list {
  max-height: 200px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.user-checkbox {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.2s;
}

.user-checkbox:hover {
  background: #e5e7eb;
}

.user-checkbox input[type="checkbox"] {
  margin: 0;
  flex-shrink: 0;
}

.user-checkbox .user-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.user-checkbox .user-name {
  font-weight: 500;
  color: #374151;
}

.user-checkbox .user-account {
  font-size: 12px;
  color: #6b7280;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .permission-management {
    padding: 16px;
  }
  
  .filter-row {
    flex-direction: column;
    align-items: stretch;
  }
  
  .filter-row > * {
    min-width: unset;
  }
  
  .stats-grid {
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 12px;
  }
  
  .action-buttons {
    flex-direction: column;
  }
  
  .info-grid {
    grid-template-columns: 1fr;
  }
  
  .role-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
}

@media (max-width: 480px) {
  .user-info {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .roles-list {
    flex-direction: column;
  }
  
  .permissions-grid {
    grid-template-columns: 1fr;
  }
  
  .select-all-controls {
    flex-direction: column;
    gap: 8px;
    align-items: flex-start;
  }
}

/* 動畫效果 */
.role-card,
.permission-item,
.user-checkbox {
  transition: all 0.2s ease;
}

.role-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

/* 載入動畫 */
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.loading .role-card,
.loading .permission-item {
  animation: pulse 1.5s ease-in-out infinite;
}



/* 預設模態框樣式（用戶詳情和批量分配） */
.permission-management :deep(.modal-content) {
  width: 85%;
  max-width: 1000px;
  max-height: 85vh;
}

/* 分配角色彈窗 - 較窄 */
.permission-management :deep(.assign-role-modal .modal-content) {
  width: 50% !important;
  max-width: 500px !important;
}

/* 響應式調整 */
@media (max-width: 768px) {
  .permission-management :deep(.assign-role-modal .modal-content) {
    width: 90% !important;
    max-width: none !important;
  }
}

/* 新增：頭像相關樣式 */
.user-avatar-container {
  position: relative;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
}

.user-avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
  border: 2px solid #e5e7eb;
  transition: all 0.2s ease;
}

.user-avatar-img:hover {
  border-color: #3b82f6;
  transform: scale(1.05);
}

.user-avatar-fallback {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: #3b82f6;
  color: white;
  display: none;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 16px;
  border-radius: 50%;
}

/* 用戶詳情中的大頭像 */
.user-header {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 24px;
  padding: 20px;
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
  border-radius: 12px;
  border: 1px solid #e5e7eb;
}

.user-avatar-large-container {
  position: relative;
  width: 80px;
  height: 80px;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
}

.user-avatar-large {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
  border: 3px solid #3b82f6;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.2);
}

.user-avatar-large-fallback {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #3b82f6, #1e40af);
  color: white;
  display: none;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 32px;
  border-radius: 50%;
  border: 3px solid #3b82f6;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.2);
}

.user-basic-info {
  flex: 1;
}

.user-display-name {
  margin: 0 0 8px 0;
  font-size: 24px;
  font-weight: 700;
  color: #1f2937;
}

.user-display-account {
  margin: 0;
  font-size: 16px;
  color: #6b7280;
  font-weight: 500;
}

/* 批量選擇中的小頭像 */
.checkbox-user-info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
}

.user-avatar-small-container {
  position: relative;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
}

.user-avatar-small {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
  border: 2px solid #d1d5db;
  transition: all 0.2s ease;
}

.user-avatar-small-fallback {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: #6b7280;
  color: white;
  display: none;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 12px;
  border-radius: 50%;
  border: 2px solid #d1d5db;
}

/* 懸停效果 */
.user-checkbox:hover .user-avatar-img,
.user-checkbox:hover .user-avatar-small {
  border-color: #3b82f6;
  transform: scale(1.05);
}

/* 載入動畫 */
@keyframes avatarPulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

.loading .user-avatar-img,
.loading .user-avatar-large,
.loading .user-avatar-small {
  animation: avatarPulse 1.5s ease-in-out infinite;
}

/* 批量分配佈局 */
.batch-assign-layout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 32px;
  min-height: 450px;
}

.batch-user-section {
  border-right: 1px solid #e5e7eb;
  padding-right: 24px;
  display: flex; /* 新增：使用 flex 佈局 */
  flex-direction: column; /* 新增：垂直方向 */
}

.batch-form-section {
  padding-left: 8px;
  display: flex; /* 新增：使用 flex 佈局 */
  flex-direction: column; /* 新增：垂直方向 */
}

.batch-form-section .form-group {
  margin-bottom: 20px;
}

/* 用戶選擇區域調整 */
.batch-user-section .user-selection {
  max-height: 650px;
  overflow-y: auto;
  flex: 1;
}

.batch-user-section .user-checkbox-list {
  max-height: 380px;
}

/* 讓右側表單區域也能充分利用空間 */
.batch-form-section {
  justify-content: flex-start; /* 新增：從頂部開始排列 */
}

/* 響應式調整 */
@media (max-width: 768px) {
  .batch-assign-layout {
    grid-template-columns: 1fr;
    gap: 24px;
  }
  
  .batch-user-section {
    border-right: none;
    border-bottom: 1px solid #e5e7eb;
    padding-right: 0;
    padding-bottom: 24px;
  }
  
  .batch-form-section {
    padding-left: 0;
  }
  
  .batch-user-section .user-selection {
    max-height: 250px;
  }
  
  .batch-user-section .user-checkbox-list {
    max-height: 180px;
  }
}

/* 調整模態框寬度以容納新佈局 */
.permission-management :deep(.modal-content) {
  width: 85%;
  max-width: 1000px;
  max-height: 85vh; /* 新增：限制最大高度，避免超出視窗 */
}
</style>