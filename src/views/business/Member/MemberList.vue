<template>
  <div>
    <div>
      <!-- 搜尋區域 - 使用 BaseSection -->
      <BaseSection style="margin-bottom: 24px;">
        <PageTitleBar title="會員管理">
        <template #actions>

        </template>
      </PageTitleBar>
        <div style="display: flex; gap: 20px; align-items: end; flex-wrap: wrap;">
          <div style="min-width: 120px;">
            <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">身份篩選</label>
            <BaseSelect
              v-model="searchFilters.role"
              :options="roleFilterOptions"
              placeholder="請選擇"
              @change="performSearch"
            />
          </div>

          <div style="min-width: 120px;">
            <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">年級</label>
            <BaseSelect
              v-model="searchFilters.grade"
              :options="gradeFilterOptions"
              placeholder="請選擇"
              @change="performSearch"
            />
          </div>

            <!-- 帳號狀態篩選 -->
            <div style="min-width: 120px;">
              <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">帳號狀態</label>
              <BaseSelect
                v-model="searchFilters.status"
                :options="statusFilterOptions"
                placeholder="請選擇"
                @change="performSearch"
              />
            </div>
            
            <!-- 驗證狀態篩選 -->
            <div style="min-width: 120px;">
              <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">驗證狀態</label>
              <BaseSelect
                v-model="searchFilters.verified"
                :options="verifiedFilterOptions"
                placeholder="請選擇"
                @change="performSearch"
              />
            </div>

          <div style="min-width: 200px; max-width: 300px;">
            <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">姓名搜尋</label>
            <BaseInput
              v-model="searchFilters.name"
              placeholder="請輸入姓名進行搜尋"
              @input="handleNameInput"
            />
          </div>

          <div style="display: flex; gap: 8px; padding-bottom: 2px; flex: 1;">
            <!-- <BaseButton @click="performSearch" variant="primary" size="md">
              🔍 查詢
            </BaseButton> -->
            <BaseButton @click="clearSearch" variant="secondary" size="md">
              ↻ 清除
           </BaseButton>
            <BaseButton 
              @click="goToAddMember" 
             variant="primary"
             style="margin-left: auto;"
           >
             新增會員
            </BaseButton>
          </div>
        </div>
    
      </BaseSection>

      <!-- 表格區域 - 使用 DataTable 組件 -->
      <DataTable
        :columns="tableColumns"
        :rows="paginatedMemberList"
        :loading="loading"
        :empty-message="error || '沒有找到會員資料'"
      >
        <!-- 帳號欄位 -->
        <template #account="{ row }">
          <strong>{{ row.account }}</strong>
        </template>

        <!-- 姓名欄位 -->
        <template #name="{ row }">
          {{ row.name }}
        </template>

        <!-- 身份欄位 -->
        <template #role="{ row }">
          <span v-if="row.role === 'student'">學生</span>
          <span v-else-if="row.role === 'teacher'">老師</span>
          <span v-else>{{ row.role }}</span>
        </template>

        <!-- 年級欄位 -->
        <template #grade="{ row }">
          <span style="background: #f3f4f6; padding: 4px 8px; border-radius: 4px; font-size: 12px;">
            {{ getGradeDisplay(row) }}
          </span>
        </template>

        <!-- 帳號狀態欄位 -->
        <template #status="{ row }">
          <span :style="{ 
            color: getStatusValue(row.status) ? '#10b981' : '#ef4444',
            fontWeight: '500'
          }">
            {{ getStatusValue(row.status) ? '啟用' : '停用' }}
          </span>
        </template>

        <!-- 驗證狀態欄位 -->
        <template #verified="{ row }">
          <span :style="{ 
            color: getVerifiedValue(row.verified) ? '#10b981' : '#ef4444',
            fontWeight: '500'
          }">
            {{ getVerifiedValue(row.verified) ? '已驗證' : '未驗證' }}
          </span>
        </template>

        <!-- 操作欄位 -->
        <template #actions="{ row }">
          <div style="display: flex; gap: 8px;">
            <BaseButton @click="viewMemberProfile(row.id)" variant="primary" size="sm">
              檢視
            </BaseButton>
            <BaseButton 
              @click="confirmDelete(row.name, row.account, row.id)" 
              variant="danger" 
              size="sm"
            >
              刪除
            </BaseButton>
          </div>
        </template>
      </DataTable>

      <!-- 分頁組件 -->
      <Pagination 
        v-if="memberList.length > 0"
        :page="currentPage" 
        :pageSize="pageSize" 
        :total="memberList.length"
        @update:page="handlePageChange"
      />
    </div>

    <!-- Toast 訊息 -->
    <ToastHost :messages="toastMessages" @close="removeToast" />

    <!-- 新增會員彈窗 -->
    <BaseModal :open="showAddMemberModal" @close="closeAddMemberModal" size="large">
      <!-- 彈窗內容保持不變 -->
      <div>
        <!-- 彈窗標題 -->
        <div style="margin-bottom: 24px;">
          <h3 style="margin: 0; font-size: 20px; font-weight: 600;">新增會員</h3>
        </div>

        <!-- 身份選擇器 - 使用 BaseSection -->
        <BaseSection style="margin-bottom: 24px;">
          <template #header>
            <h4 style="margin: 0;">選擇身份類型</h4>
          </template>
          <div style="display: flex; gap: 12px; align-items: center;">
            <BaseButton 
              type="button"
              @click="selectRole('student')"
              :variant="addMemberForm.role === 'student' ? 'primary' : 'secondary'"
            >
              學生
            </BaseButton>
            <BaseButton 
              type="button"
              @click="selectRole('teacher')"
              :variant="addMemberForm.role === 'teacher' ? 'primary' : 'secondary'"
            >
              老師
            </BaseButton>
            <!-- 🆕 測試資料按鈕 -->
            <BaseButton 
              @click="fillTestData"
              variant="ghost"
              size="sm"
              :disabled="addMemberLoading"
            >
              填入測試資料
            </BaseButton>
          </div>
        </BaseSection>

        <!-- 表單內容 -->
        <form @submit.prevent="handleAddMember">
          <!-- 基本資料區域 - 使用 BaseSection -->
          <BaseSection style="margin-bottom: 24px;">
            <template #header>
              <h4 style="margin: 0;">基本資料</h4>
            </template>
            
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 20px;">
              <div>
                <label style="display: block; margin-bottom: 6px; font-weight: 500;">
                  帳號 <span style="color: #ef4444;">*</span>
                </label>
                <BaseInput
                  v-model="addMemberForm.account"
                  placeholder="請輸入帳號"
                  :disabled="addMemberLoading"
                  :state="addMemberErrors.account ? 'error' : 'normal'"
                  :message="addMemberErrors.account"
                />
              </div>
              
              <div>
                <label style="display: block; margin-bottom: 6px; font-weight: 500;">
                  姓名 <span style="color: #ef4444;">*</span>
                </label>
                <BaseInput
                  v-model="addMemberForm.name"
                  placeholder="請輸入姓名"
                  :disabled="addMemberLoading"
                  :state="addMemberErrors.name ? 'error' : 'normal'"
                  :message="addMemberErrors.name"
                />
              </div>
            </div>

            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 20px;">
              <div>
                <label style="display: block; margin-bottom: 6px; font-weight: 500;">
                  性別 <span style="color: #ef4444;">*</span>
                </label>
                <BaseSelect
                  v-model="addMemberForm.gender"
                  :options="genderOptions"
                  placeholder="請選擇性別"
                  :disabled="addMemberLoading"
                />
              </div>
              
              <div>
                <label style="display: block; margin-bottom: 6px; font-weight: 500;">
                  生日 <span style="color: #ef4444;">*</span>
                </label>
                <BaseInput
                  v-model="addMemberForm.birthday"
                  type="date"
                  :disabled="addMemberLoading"
                />
              </div>
            </div>

            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 20px;">
              <div>
                <label style="display: block; margin-bottom: 6px; font-weight: 500;">
                  Email <span style="color: #ef4444;">*</span>
                </label>
                <BaseInput
                  v-model="addMemberForm.email"
                  type="email"
                  placeholder="請輸入電子郵件"
                  :disabled="addMemberLoading"
                  :state="addMemberErrors.email ? 'error' : 'normal'"
                  :message="addMemberErrors.email"
                />
              </div>
              
              <div>
                <label style="display: block; margin-bottom: 6px; font-weight: 500;">
                  電話
                </label>
                <BaseInput
                  v-model="addMemberForm.phone"
                  placeholder="請輸入電話號碼"
                  :disabled="addMemberLoading"
                  :state="addMemberErrors.phone ? 'error' : 'normal'"
                  :message="addMemberErrors.phone"
                />
              </div>
            </div>

            <div>
              <label style="display: block; margin-bottom: 6px; font-weight: 500;">
                住址
              </label>
              <BaseInput
                v-model="addMemberForm.address"
                placeholder="請輸入住址"
                :disabled="addMemberLoading"
              />
            </div>
          </BaseSection>

          <!-- 帳戶安全 - 使用 BaseSection -->
          <BaseSection style="margin-bottom: 24px;">
            <template #header>
              <h4 style="margin: 0;">帳戶安全</h4>
            </template>
            
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px;">
              <div>
                <label style="display: block; margin-bottom: 6px; font-weight: 500;">
                  密碼 <span style="color: #ef4444;">*</span>
                </label>
                <BaseInput
                  v-model="addMemberForm.password"
                  type="password"
                  placeholder="請輸入密碼（至少8個字元）"
                  :disabled="addMemberLoading"
                  :state="addMemberErrors.password ? 'error' : 'normal'"
                  :message="addMemberErrors.password"
                  @input="checkPasswordStrength"
                />
                <div style="margin-top: 8px; font-size: 0.875rem;">
                  <div :style="{ color: passwordRequirements.length ? '#10b981' : '#64748b' }">
                    <span>{{ passwordRequirements.length ? '✓' : '○' }}</span>
                    至少8個字元
                  </div>
                  <div :style="{ color: passwordRequirements.letter ? '#10b981' : '#64748b' }">
                    <span>{{ passwordRequirements.letter ? '✓' : '○' }}</span>
                    包含英文字母
                  </div>
                  <div :style="{ color: passwordRequirements.number ? '#10b981' : '#64748b' }">
                    <span>{{ passwordRequirements.number ? '✓' : '○' }}</span>
                    包含數字
                  </div>
                </div>
              </div>
              
              <div>
                <label style="display: block; margin-bottom: 6px; font-weight: 500;">
                  確認密碼 <span style="color: #ef4444;">*</span>
                </label>
                <BaseInput
                  v-model="addMemberForm.confirmPassword"
                  type="password"
                  placeholder="請再次輸入密碼"
                  :disabled="addMemberLoading"
                  :state="passwordMatchError ? 'error' : 'normal'"
                  :message="passwordMatchError"
                  @input="checkPasswordMatch"
                />
              </div>
            </div>
          </BaseSection>

          <!-- 學生特定資料 - 使用 BaseSection -->
          <BaseSection v-if="addMemberForm.role === 'student'" style="margin-bottom: 24px;">
            <template #header>
              <h4 style="margin: 0;">學生資料</h4>
            </template>
            
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 20px;">
              <div>
                <label style="display: block; margin-bottom: 6px; font-weight: 500;">
                  年級
                </label>
                <BaseSelect
                  v-model="addMemberForm.grade"
                  :options="addMemberGradeOptions"
                  placeholder="請選擇年級"
                  :disabled="addMemberLoading"
                />
              </div>
              
              <div>
                <label style="display: block; margin-bottom: 6px; font-weight: 500;">
                  入學日
                </label>
                <BaseInput
                  v-model="addMemberForm.enrollDate"
                  type="date"
                  :disabled="addMemberLoading"
                />
              </div>
            </div>

            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px;">
              <div>
                <label style="display: block; margin-bottom: 6px; font-weight: 500;">
                  家長姓名
                </label>
                <BaseInput
                  v-model="addMemberForm.guardianName"
                  placeholder="請輸入家長姓名"
                  :disabled="addMemberLoading"
                />
              </div>
              
              <div>
                <label style="display: block; margin-bottom: 6px; font-weight: 500;">
                  家長電話
                </label>
                <BaseInput
                  v-model="addMemberForm.guardianPhone"
                  placeholder="請輸入家長電話"
                  :disabled="addMemberLoading"
                />
              </div>
            </div>
          </BaseSection>

          <!-- 教師特定資料 - 使用 BaseSection -->
          <BaseSection v-if="addMemberForm.role === 'teacher'" style="margin-bottom: 24px;">
            <template #header>
              <h4 style="margin: 0;">教師資料</h4>
            </template>
            
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px;">
              <!-- <div>
                <label style="display: block; margin-bottom: 6px; font-weight: 500;">
                  專長
                </label>
                <BaseInput
                  v-model="addMemberForm.specialty"
                  placeholder="請輸入專長領域"
                  :disabled="addMemberLoading"
                />
              </div> -->
              
              <div>
                <label style="display: block; margin-bottom: 6px; font-weight: 500;">
                  到職日
                </label>
                <BaseInput
                  v-model="addMemberForm.hireDate"
                  type="date"
                  :disabled="addMemberLoading"
                />
              </div>
            </div>
          </BaseSection>

          <!-- 按鈕區域 -->
          <div style="display: flex; justify-content: flex-end; gap: 12px; margin-top: 32px;">
            <BaseButton 
              @click="closeAddMemberModal" 
              variant="secondary"
              :disabled="addMemberLoading"
            >
              取消
            </BaseButton>
            <BaseButton 
              type="submit"
              variant="primary"
              :loading="addMemberLoading"
              :disabled="!canSubmitAddMember"
            >
              {{ addMemberLoading ? '新增中...' : '新增會員' }}
            </BaseButton>
          </div>
        </form>
      </div>
    </BaseModal>

    <!-- 個人資料檢視/編輯彈窗 -->
    <BaseModal :open="showProfileModal" @close="closeProfileModal" size="large">
      <div v-if="profileLoading" style="text-align: center; padding: 60px;">
        <div class="loading-spinner" style="margin: 0 auto 16px;"></div>
        <p>正在載入個人資料...</p>
      </div>

      <div v-else-if="!currentProfileData" style="text-align: center; padding: 60px;">
        <div style="font-size: 48px; margin-bottom: 16px;">📋</div>
        <h3>查無會員資料</h3>
        <p>請檢查網址或聯繫系統管理員</p>
      </div>

      <div v-else style="max-width: 900px; max-height: 80vh; overflow-y: auto;">
        <!-- 彈窗標題 -->
<div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; padding-bottom: 12px; border-bottom: 1px solid #e5e7eb;">
  <h3 style="margin: 0; font-size: 16px; font-weight: 600;">
    {{ profileEditMode ? '編輯會員資料' : '會員資料檢視' }}
  </h3>
  <BaseButton 
    v-if="!profileEditMode && canEditProfile" 
    type="button"
    variant="primary"
    size="sm"
    @click="enterProfileEditMode"
  >
    📝 編輯資料
  </BaseButton>
</div>

        <form @submit.prevent="handleProfileSubmit">
          <!-- 頭像與基本資訊區域 -->
<BaseSection style="margin-bottom: 16px;">
  <div style="display: flex; align-items: center; gap: 18px;">
    <!-- 頭像區域 -->
    <AvatarUpload
      :member-id="currentProfileData?.member?.id"
      :member-name="currentProfileData?.member?.name"
      :edit-mode="profileEditMode && canEditProfile"
      :avatar-version="avatarVersion"
      @upload-success="handleAvatarSuccess"
      @upload-error="handleAvatarError"
      @delete-success="handleAvatarSuccess"
      @delete-error="handleAvatarError"
    />
    
    <!-- 基本資訊 -->
    <div style="flex: 1;">
      <h2 style="margin: 0 0 6px 0; font-size: 18px; font-weight: 600;">
        {{ currentProfileData?.member?.name }}
      </h2>
      <p style="margin: 0 0 8px 0; color: #6b7280; font-size: 13px;">
        {{ currentProfileData?.member?.account }}
      </p>
      <div :class="getProfileRoleBadgeClass()" style="display: inline-block; padding: 3px 10px; border-radius: 16px; font-size: 12px; font-weight: 500;">
        {{ getProfileRoleBadgeText() }}
      </div>
    </div>
  </div>
</BaseSection>

         <!-- 基本資料 -->
<BaseSection style="margin-bottom: 16px;">
  <template #header>
    <h3 style="margin: 0; font-size: 14px; font-weight: 600;">👤 基本資料</h3>
  </template>
  
  <div style="display: grid; grid-template-columns: 160px 240px 120px 160px; gap: 16px;">
    <div>
      <label style="display: block; margin-bottom: 6px; font-weight: 500; color: #6b7280; font-size: 12px;">
        帳號
      </label>
      <div style="padding: 8px 12px; background: #f9fafb; border-radius: 6px; border: 1px solid #e5e7eb; color: #6b7280; font-size: 13px;">
        {{ currentProfileData.member.account }}
      </div>
    </div>

    <div>
      <label style="display: block; margin-bottom: 6px; font-weight: 500; color: #6b7280; font-size: 12px;">
        姓名
      </label>
      <BaseInput
        v-if="profileEditMode && canEditProfile"
        v-model="profileFormData.name"
        :state="profileFormErrors.name ? 'error' : 'normal'"
        :message="profileFormErrors.name"
        placeholder="請輸入姓名"
        style="font-size: 13px;"
      />
      <div v-else style="padding: 8px 12px; background: #f9fafb; border-radius: 6px; border: 1px solid #e5e7eb; font-size: 13px;">
        {{ currentProfileData.member.name }}
      </div>
    </div>

    <div>
      <label style="display: block; margin-bottom: 6px; font-weight: 500; color: #6b7280; font-size: 12px;">
        性別
      </label>
      <BaseSelect
        v-if="profileEditMode && canEditProfile"
        v-model="profileFormData.gender"
        :options="genderOptions"
        placeholder="請選擇性別"
        style="font-size: 13px;"
      />
      <div v-else style="padding: 8px 12px; background: #f9fafb; border-radius: 6px; border: 1px solid #e5e7eb; font-size: 13px;">
        {{ getGenderDisplay(getDisplayValue('gender')) }}
      </div>
    </div>

    <div>
      <label style="display: block; margin-bottom: 6px; font-weight: 500; color: #6b7280; font-size: 12px;">
        生日
      </label>
      <BaseInput
        v-if="profileEditMode && canEditProfile"
        v-model="profileFormData.birthday"
        type="date"
        style="font-size: 13px;"
      />
      <div v-else style="padding: 8px 12px; background: #f9fafb; border-radius: 6px; border: 1px solid #e5e7eb; font-size: 13px;">
        {{ formatDate(getDisplayValue('birthday')) }}
      </div>
    </div>
  </div>
</BaseSection>

          <!-- 聯絡資訊 -->
<BaseSection style="margin-bottom: 16px;">
  <template #header>
    <h3 style="margin: 0; font-size: 14px; font-weight: 600;">📧 聯絡資訊</h3>
  </template>
  
  <div style="display: grid; grid-template-columns: 240px 160px 320px; gap: 16px;">
    <div>
      <label style="display: block; margin-bottom: 6px; font-weight: 500; color: #6b7280; font-size: 12px;">
        Email
      </label>
      <BaseInput
        v-if="profileEditMode && canEditProfile"
        v-model="profileFormData.email"
        type="email"
        :state="profileFormErrors.email ? 'error' : 'normal'"
        :message="profileFormErrors.email"
        placeholder="請輸入Email"
        style="font-size: 13px;"
      />
      <div v-else style="padding: 8px 12px; background: #f9fafb; border-radius: 6px; border: 1px solid #e5e7eb; font-size: 13px;">
        {{ currentProfileData.member.email || '-' }}
      </div>
    </div>

    <div>
      <label style="display: block; margin-bottom: 6px; font-weight: 500; color: #6b7280; font-size: 12px;">
        電話
      </label>
      <BaseInput
        v-if="profileEditMode && canEditProfile"
        v-model="profileFormData.phone"
        :state="profileFormErrors.phone ? 'error' : 'normal'"
        :message="profileFormErrors.phone"
        placeholder="請輸入電話號碼"
        style="font-size: 13px;"
      />
      <div v-else style="padding: 8px 12px; background: #f9fafb; border-radius: 6px; border: 1px solid #e5e7eb; font-size: 13px;">
        {{ currentProfileData.member.phone || '-' }}
      </div>
    </div>

    <div>
      <label style="display: block; margin-bottom: 6px; font-weight: 500; color: #6b7280; font-size: 12px;">
        地址
      </label>
      <BaseInput
        v-if="profileEditMode && canEditProfile"
        v-model="profileFormData.address"
        placeholder="請輸入地址"
        style="font-size: 13px;"
      />
      <div v-else style="padding: 8px 12px; background: #f9fafb; border-radius: 6px; border: 1px solid #e5e7eb; font-size: 13px;">
        {{ getDisplayValue('address') || '-' }}
      </div>
    </div>
  </div>
</BaseSection>

          <!-- 學生專屬資料 -->
<BaseSection v-if="isProfileStudent && currentProfileData.student" style="margin-bottom: 16px;">
  <template #header>
    <h3 style="margin: 0; font-size: 14px; font-weight: 600;">🎓 學生資料</h3>
  </template>
  
  <div style="display: grid; grid-template-columns: 120px 160px 160px 144px; gap: 16px;">
    <div>
      <label style="display: block; margin-bottom: 6px; font-weight: 500; color: #6b7280; font-size: 12px;">
        年級
      </label>
      <BaseSelect
        v-if="profileEditMode && canEditProfile"
        v-model="profileFormData.grade"
        :options="addMemberGradeOptions"
        placeholder="請選擇年級"
        style="font-size: 13px;"
      />
      <div v-else style="padding: 8px 12px; background: #f9fafb; border-radius: 6px; border: 1px solid #e5e7eb; font-size: 13px;">
        <div style="display: flex; align-items: center; gap: 6px;">
          <div>{{ currentProfileData.student.grade || '-' }}</div>
          <span style="color: #6b7280; font-size: 11px;">
            {{ getGradeText(currentProfileData.student.grade) }}
          </span>
        </div>
      </div>
    </div>

    <div>
      <label style="display: block; margin-bottom: 6px; font-weight: 500; color: #6b7280; font-size: 12px;">
        入學日
      </label>
      <BaseInput
        v-if="profileEditMode && canEditProfile"
        v-model="profileFormData.enrollDate"
        type="date"
        style="font-size: 13px;"
      />
      <div v-else style="padding: 8px 12px; background: #f9fafb; border-radius: 6px; border: 1px solid #e5e7eb; font-size: 13px;">
        {{ formatDate(currentProfileData.student.enrollDate) }}
      </div>
    </div>

    <div>
      <label style="display: block; margin-bottom: 6px; font-weight: 500; color: #6b7280; font-size: 12px;">
        家長姓名
      </label>
      <BaseInput
        v-if="profileEditMode && canEditProfile"
        v-model="profileFormData.guardianName"
        placeholder="請輸入家長姓名"
        style="font-size: 13px;"
      />
      <div v-else style="padding: 8px 12px; background: #f9fafb; border-radius: 6px; border: 1px solid #e5e7eb; font-size: 13px;">
        {{ currentProfileData.student.guardianName || '-' }}
      </div>
    </div>

    <div>
      <label style="display: block; margin-bottom: 6px; font-weight: 500; color: #6b7280; font-size: 12px;">
        家長電話
      </label>
      <BaseInput
        v-if="profileEditMode && canEditProfile"
        v-model="profileFormData.guardianPhone"
        placeholder="請輸入家長電話"
        style="font-size: 13px;"
      />
      <div v-else style="padding: 8px 12px; background: #f9fafb; border-radius: 6px; border: 1px solid #e5e7eb; font-size: 13px;">
        {{ currentProfileData.student.guardianPhone || '-' }}
      </div>
    </div>
  </div>
</BaseSection>

          <!-- 教師專屬資料 -->
<BaseSection v-if="isProfileTeacher && currentProfileData.teacher" style="margin-bottom: 16px;">
  <template #header>
    <h3 style="margin: 0; font-size: 14px; font-weight: 600;">👨‍🏫 教師資料</h3>
  </template>
  
  <div style="display: grid; grid-template-columns: 160px 160px 120px; gap: 16px;">
    <!-- <div>
      <label style="display: block; margin-bottom: 6px; font-weight: 500; color: #6b7280; font-size: 12px;">
        專長
      </label>
      <BaseInput
        v-if="profileEditMode && canEditProfile"
        v-model="profileFormData.specialty"
        placeholder="請輸入專長"
        style="font-size: 13px;"
      />
      <div v-else style="padding: 8px 12px; background: #f9fafb; border-radius: 6px; border: 1px solid #e5e7eb; font-size: 13px;">
        {{ currentProfileData.teacher.specialty || '-' }}
      </div>
    </div> -->

    <div>
      <label style="display: block; margin-bottom: 6px; font-weight: 500; color: #6b7280; font-size: 12px;">
        到職日
      </label>
      <BaseInput
        v-if="profileEditMode && canEditProfile"
        v-model="profileFormData.hireDate"
        type="date"
        style="font-size: 13px;"
      />
      <div v-else style="padding: 8px 12px; background: #f9fafb; border-radius: 6px; border: 1px solid #e5e7eb; font-size: 13px;">
        {{ formatDate(currentProfileData.teacher.hireDate) }}
      </div>
    </div>

    <div>
      <label style="display: block; margin-bottom: 6px; font-weight: 500; color: #6b7280; font-size: 12px;">
        職位
      </label>
      <div style="padding: 8px 12px; background: #f9fafb; border-radius: 6px; border: 1px solid #e5e7eb; color: #6b7280; font-size: 13px;">
        {{ currentProfileData.teacher.position || '-' }}
      </div>
    </div>
  </div>
</BaseSection>

          <!-- 帳戶狀態 -->
<BaseSection style="margin-bottom: 16px;">
  <template #header>
    <h3 style="margin: 0; font-size: 14px; font-weight: 600;">🔒 帳戶狀態</h3>
  </template>
  
  <div style="display: grid; grid-template-columns: 120px 120px 200px; gap: 16px;">
    <div>
      <label style="display: block; margin-bottom: 6px; font-weight: 500; color: #6b7280; font-size: 12px;">
        帳戶狀態
      </label>
      <BaseSelect
        v-if="profileEditMode && canEditProfile"
        v-model="profileFormData.status"
        :options="profileStatusOptions"
        style="font-size: 13px;"
      />
      <div v-else style="padding: 8px 12px; background: #f9fafb; border-radius: 6px; border: 1px solid #e5e7eb; font-size: 13px;">
        <span :class="getProfileStatusDisplay().class">
          {{ getProfileStatusDisplay().text }}
        </span>
      </div>
    </div>

    <div>
      <label style="display: block; margin-bottom: 6px; font-weight: 500; color: #6b7280; font-size: 12px;">
        Email驗證
      </label>
      <div style="padding: 8px 12px; background: #f9fafb; border-radius: 6px; border: 1px solid #e5e7eb; font-size: 13px;">
        <span :class="getProfileVerifiedDisplay().class">
          {{ getProfileVerifiedDisplay().text }}
        </span>
      </div>
    </div>

    <div>
      <label style="display: block; margin-bottom: 6px; font-weight: 500; color: #6b7280; font-size: 12px;">
        建立時間
      </label>
      <div style="padding: 8px 12px; background: #f9fafb; border-radius: 6px; border: 1px solid #e5e7eb; font-size: 13px;">
        {{ formatDateTime(currentProfileData.member.createTime) }}
      </div>
    </div>

    <div style="grid-column: 1 / -1; max-width: 400px;">
      <label style="display: block; margin-bottom: 6px; font-weight: 500; color: #6b7280; font-size: 12px;">
        備註
      </label>
      <BaseInput
        v-if="profileEditMode && canEditProfile"
        v-model="profileFormData.remark"
        placeholder="請輸入備註"
        style="font-size: 13px;"
      />
      <div v-else style="padding: 8px 12px; background: #f9fafb; border-radius: 6px; border: 1px solid #e5e7eb; font-size: 13px;">
        {{ getDisplayValue('remark') || '-' }}
      </div>
    </div>
  </div>
</BaseSection>

          <!-- 操作按鈕區域 -->
          <div v-if="profileEditMode" style="display: flex; justify-content: flex-end; gap: 12px; margin-top: 32px; padding-top: 24px; border-top: 1px solid #e5e7eb;">
            <BaseButton 
              type="button"
              variant="secondary"
              @click="cancelProfileEdit"
            >
              取消編輯
            </BaseButton>
            
            <BaseButton 
              type="submit" 
              variant="primary"
              :loading="profileSubmitting"
            >
              儲存變更
            </BaseButton>
          </div>
        </form>
      </div>
    </BaseModal>

    <!-- 個人資料確認對話框 -->
    <BaseModal :open="showProfileConfirmModal" @close="showProfileConfirmModal = false">
      <div style="text-align: center; padding: 20px;">
        <div style="font-size: 48px; margin-bottom: 16px;">💾</div>
        <h3 style="margin-bottom: 12px;">確定要儲存變更嗎？</h3>
        <p style="color: #6b7280; margin-bottom: 24px;">系統將更新個人資料</p>
        
        <div style="display: flex; justify-content: center; gap: 12px;">
          <BaseButton @click="showProfileConfirmModal = false" variant="secondary">
            取消
          </BaseButton>
          <BaseButton @click="confirmProfileSave" variant="primary" :loading="profileSubmitting">
            確定儲存
          </BaseButton>
        </div>
      </div>
    </BaseModal>

  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import BaseSection from '@/components/base/BaseSection.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import DataTable from '@/components/base/DataTable.vue'
import PageTitleBar from '@/components/base/PageTitleBar.vue'
import Pagination from '@/components/base/Pagination.vue'
import AvatarUpload from '@/components/base/AvatarUpload.vue'

// 引入API
import { 
  fetchMemberList, 
  deleteMember, 
  getMemberDeleteInfo, 
  getDeletePermission,
  getAddPermission,
  addMember,
  // JWT 權限檢查函數
  getCurrentUserFromToken,
  isTokenValid,
  hasPermission,
  canAddMember as canAdd,
  canDeleteMember as canDelete,
  // 個人資料相關 API
  fetchMemberProfile,
  updateMemberProfile
} from '@/api/member/member.js'

const router = useRouter()

// 狀態管理
const loading = ref(false)
const error = ref(null)
const memberList = ref([])
const toastMessages = ref([])
const toastId = ref(0)

// 分頁相關狀態
const currentPage = ref(1)
const pageSize = ref(10)

// 簡化的認證狀態
const hasAddPermission = ref(false)
const hasDeletePermission = ref(false)
const authType = ref('NONE')
const showAddMemberModal = ref(false)
const addMemberLoading = ref(false)

// 個人資料彈窗相關狀態
const showProfileModal = ref(false)
const profileLoading = ref(false)
const profileSubmitting = ref(false)
const currentProfileData = ref(null)
const profileEditMode = ref(false)
const showProfileConfirmModal = ref(false)
const canEditProfile = ref(true)
const avatarVersion = ref(Date.now())

// 在現有變數區域添加
const searchTimer = ref(null)
const searchDelay = 800

// 個人資料表單數據
const profileFormData = reactive({
  name: '',
  gender: '',
  birthday: '',
  email: '',
  phone: '',
  address: '',
  status: '',
  remark: '',
  // 學生特定
  grade: '',
  enrollDate: '',
  guardianName: '',
  guardianPhone: '',
  // 教師特定
  specialty: '',
  hireDate: ''
})

// 個人資料表單錯誤
const profileFormErrors = reactive({
  name: '',
  email: '',
  phone: ''
})

// 表格欄位定義
const tableColumns = ref([
  { key: 'account', label: '帳號' },
  { key: 'name', label: '姓名' },
  { key: 'role', label: '身份' },
  { key: 'grade', label: '年級' },
  { key: 'status', label: '帳號狀態' },
  { key: 'verified', label: '驗證狀態' },
  { key: 'actions', label: '操作' }
])

// 新增會員表單
const addMemberForm = reactive({
  account: '',
  name: '',
  gender: '',
  birthday: '',
  email: '',
  phone: '',
  address: '',
  password: '',
  confirmPassword: '',
  role: 'student',
  grade: '',
  enrollDate: '',
  guardianName: '',
  guardianPhone: '',
  specialty: '',
  hireDate: ''
})

// 新增會員表單錯誤
const addMemberErrors = reactive({
  account: '',
  name: '',
  email: '',
  phone: '',
  password: ''
})

// 密碼需求檢查
const passwordRequirements = reactive({
  length: false,
  letter: false,
  number: false
})

// 密碼確認錯誤
const passwordMatchError = ref('')

// 搜尋條件
const searchFilters = reactive({
  role: '',
  grade: '',
  status: '',
  verified: '',
  name: ''
})

// 選項數據
const roleFilterOptions = [
  { value: '', label: '全部' },
  { value: 'student', label: '學生' },
  { value: 'teacher', label: '老師' }
]

const gradeFilterOptions = [
  { value: '', label: '全部' },
  { value: '1', label: '一年級' },
  { value: '2', label: '二年級' },
  { value: '3', label: '三年級' }
]

const addMemberGradeOptions = [
  { value: '1', label: '一年級' },
  { value: '2', label: '二年級' },
  { value: '3', label: '三年級' }
]

const genderOptions = [
  { value: '男', label: '男' },
  { value: '女', label: '女' }
]

const profileStatusOptions = [
  { value: 'true', label: '啟用' },
  { value: 'false', label: '停用' }
]

const statusFilterOptions = [
  { value: '', label: '全部' },
  { value: 'true', label: '啟用' },
  { value: 'false', label: '停用' }
]

const verifiedFilterOptions = [
  { value: '', label: '全部' },
  { value: 'true', label: '已驗證' },
  { value: 'false', label: '未驗證' }
]

// 計算屬性
const paginatedMemberList = computed(() => {
  const startIndex = (currentPage.value - 1) * pageSize.value
  const endIndex = startIndex + pageSize.value
  return memberList.value.slice(startIndex, endIndex)
})

const canSubmitAddMember = computed(() => {
  return addMemberForm.account.trim() && 
         addMemberForm.name.trim() && 
         addMemberForm.email.trim() && 
         addMemberForm.role && 
         !addMemberLoading.value
})

// 個人資料相關計算屬性
const isProfileStudent = computed(() => {
  return currentProfileData.value?.member?.role === 'student'
})

const isProfileTeacher = computed(() => {
  return currentProfileData.value?.member?.role === 'teacher'
})

// 處理頁面變更
function handlePageChange(page) {
  currentPage.value = page
}

// 執行搜尋時重置到第一頁
function performSearch() {
  console.log('=== 執行搜尋 ===')
  currentPage.value = 1
  loadMemberTable()
}

// 清除搜尋時重置到第一頁
function clearSearch() {

  if (searchTimer.value) {
    clearTimeout(searchTimer.value)
    searchTimer.value = null
  }

  console.log('=== 清除搜尋條件 ===')
  searchFilters.role = ''
  searchFilters.grade = ''
  searchFilters.status = ''
  searchFilters.verified = ''
  searchFilters.name = ''
  currentPage.value = 1
  loadMemberTable()
}

function handleNameInput() {
  if (searchTimer.value) {
    clearTimeout(searchTimer.value)
  }
  
  searchTimer.value = setTimeout(() => {
    performSearch()
  }, searchDelay)
}

// 簡化的認證檢查
async function checkAuth() {
  try {
    console.log('=== 詳細 JWT 調試 ===')
    
    const token = localStorage.getItem('jwtToken')
    console.log('🔍 Token 存在:', !!token)
    
    if (!token) {
      console.log('❌ 沒有 Token')
      return false
    }
    
    console.log('🔍 Token 長度:', token.length)
    console.log('🔍 Token 前50字符:', token.substring(0, 50))
    
    const isValid = isTokenValid()
    console.log('🔍 Token 有效性:', isValid)
    
    if (!isValid) {
      console.log('❌ Token 無效或已過期')
      return false
    }
    
    const currentUser = getCurrentUserFromToken()
    console.log('🔍 解析的用戶信息:', currentUser)
    
    if (!currentUser) {
      console.log('❌ 無法解析用戶信息')
      return false
    }
    
    console.log('✅ JWT 認證成功')
    return true
    
  } catch (error) {
    console.error('❌ JWT 認證檢查失敗:', error)
    return false
  }
}

// 載入會員表格
async function loadMemberTable() {
  console.log('=== 開始載入會員表格 ===')
  
  loading.value = true
  error.value = null

  try {
    const role = searchFilters.role?.trim() || ''
    const grade = searchFilters.grade?.trim() || ''
    const status = searchFilters.status?.trim() || ''
    const verified = searchFilters.verified?.trim() || ''
    const name = searchFilters.name?.trim() || ''

    console.log('搜尋條件:', { role, grade, status, verified, name })

    const params = {}
    if (role) params.role = role
    if (grade) params.grade = grade
    if (status) {
      params.status = status === 'true' ? true : false
      console.log('轉換後的 status:', params.status, '(原始值:', status, ')')
    }
    if (verified) {
      params.verified = verified === 'true' ? true : false
      console.log('轉換後的 verified:', params.verified, '(原始值:', verified, ')')
    }
    if (name) params.name = name

    console.log('API參數:', params)

    const data = await fetchMemberList(params)
    console.log('API 回應數據:', data)
    
    let memberData = []
    if (Array.isArray(data)) {
      memberData = data
    } else if (data.data && Array.isArray(data.data)) {
      memberData = data.data
    } else if (data.authType) {
      console.log('從 API 更新認證方式:', data.authType)
      
      if (Array.isArray(data.data)) {
        memberData = data.data
      }
    } else {
      throw new Error('數據格式錯誤：期望陣列或包含 data 陣列的物件')
    }

    memberList.value = memberData
    console.log('=== 載入完成，共 ' + memberData.length + ' 筆數據 ===')
    
  } catch (err) {
    console.error('=== API 調用失敗 ===', err)

    let errorMessage = '載入資料失敗'
    if (err.response?.status === 401) {
      console.error('認證失效，重定向到登入頁面')
      localStorage.removeItem('jwtToken')
      router.push('/login')
      return
    } else if (err.response?.status === 403) {
      errorMessage = err.response.data?.error || err.response.data?.message || '沒有權限查看會員列表'
      console.error('權限不足:', errorMessage)
    } else if (err.message) {
      errorMessage = err.message
    }

    error.value = errorMessage
  } finally {
    loading.value = false
  }
}

// Enter 鍵處理
function handleEnterKey(event) {
  if (event.key === 'Enter') {
    performSearch()
  }
}

// 載入刪除權限
async function loadDeletePermission() {
  try {
    const perm = await getDeletePermission()
    hasDeletePermission.value = !!perm?.canDelete
  } catch (e) {
    console.error('取得刪除權限失敗', e)
    hasDeletePermission.value = false
  }
}

// 檢視會員個人資料（新的彈窗方式）
async function viewMemberProfile(memberId) {
  console.log('檢視會員個人資料:', memberId)
  showProfileModal.value = true
  await loadMemberProfile(memberId)
}

// 載入個人資料
async function loadMemberProfile(memberId) {
  if (!memberId) {
    console.error('會員 ID 不存在')
    return
  }

  profileLoading.value = true
  currentProfileData.value = null

  try {
    console.log('開始載入個人資料:', memberId)
    
    const data = await fetchMemberProfile({ id: memberId })
    console.log('個人資料 API 回應:', data)

    if (data && data.member) {
      currentProfileData.value = data
      resetProfileForm()
      canEditProfile.value = true
      console.log('個人資料載入成功')
    } else {
      throw new Error('無效的個人資料數據')
    }

  } catch (error) {
    console.error('載入個人資料失敗:', error)
    
    let errorMessage = '載入個人資料失敗'
    if (error.response?.status === 401) {
      localStorage.removeItem('jwtToken')
      router.push('/login')
      return
    } else if (error.response?.status === 403) {
      errorMessage = '沒有權限查看此會員資料'
    } else if (error.response?.data?.message) {
      errorMessage = error.response.data.message
    }
    
    showToast(errorMessage, 'error')
  } finally {
    profileLoading.value = false
  }
}

// 重置個人資料表單
function resetProfileForm() {
  if (!currentProfileData.value) return

  // 使用 getDisplayValue() 來正確取得各欄位的值
  profileFormData.name = getDisplayValue('name') || ''
  profileFormData.gender = getDisplayValue('gender') || ''
  profileFormData.birthday = getDisplayValue('birthday') || ''
  profileFormData.email = getDisplayValue('email') || ''
  profileFormData.phone = getDisplayValue('phone') || ''
  profileFormData.address = getDisplayValue('address') || ''
  profileFormData.remark = getDisplayValue('remark') || ''
  
  // 狀態需要特殊處理
  const member = currentProfileData.value.member
  profileFormData.status = member.status === true || member.status === 'true' || member.status === 1 ? 'true' : 'false'

  // 學生資料
  if (currentProfileData.value.student) {
    profileFormData.grade = getDisplayValue('grade')?.toString() || ''
    profileFormData.enrollDate = getDisplayValue('enrollDate') || ''
    profileFormData.guardianName = getDisplayValue('guardianName') || ''
    profileFormData.guardianPhone = getDisplayValue('guardianPhone') || ''
  }

  // 教師資料
  if (currentProfileData.value.teacher) {
    profileFormData.specialty = getDisplayValue('specialty') || ''
    profileFormData.hireDate = getDisplayValue('hireDate') || ''
  }

  // 清除錯誤
  profileFormErrors.name = ''
  profileFormErrors.email = ''
  profileFormErrors.phone = ''
}

// 關閉個人資料彈窗
function closeProfileModal() {
  showProfileModal.value = false
  profileEditMode.value = false
  currentProfileData.value = null
  resetProfileForm()
}

// 進入編輯模式
function enterProfileEditMode() {
  profileEditMode.value = true
}

// 取消編輯
function cancelProfileEdit() {
  profileEditMode.value = false
  resetProfileForm()
}

// 處理個人資料表單提交
function handleProfileSubmit() {
  if (!validateProfileForm()) {
    showToast('請檢查表單內容', 'error')
    return
  }
  showProfileConfirmModal.value = true
}

// 驗證個人資料表單
function validateProfileForm() {
  let isValid = true
  
  // 清除之前的錯誤
  profileFormErrors.name = ''
  profileFormErrors.email = ''
  profileFormErrors.phone = ''

  // 姓名驗證
  if (!profileFormData.name.trim()) {
    profileFormErrors.name = '請輸入姓名'
    isValid = false
  }

  // Email 驗證
  if (!profileFormData.email.trim()) {
    profileFormErrors.email = '請輸入電子郵件'
    isValid = false
  } else {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(profileFormData.email.trim())) {
      profileFormErrors.email = '請輸入有效的電子郵件格式'
      isValid = false
    }
  }

  // 手機號碼驗證
  if (profileFormData.phone.trim()) {
    const phoneRegex = /^[0-9-+\s()]{8,20}$/
    if (!phoneRegex.test(profileFormData.phone.trim())) {
      profileFormErrors.phone = '請輸入有效的手機號碼格式 (09xxxxxxxx)'
      isValid = false
    }
  }

  return isValid
}

// 確認儲存個人資料
async function confirmProfileSave() {
  showProfileConfirmModal.value = false
  profileSubmitting.value = true

  try {
    const memberId = currentProfileData.value.member.id
    
    // 準備要更新的數據
    const updateData = {
      id: memberId,
      name: profileFormData.name.trim(),
      gender: profileFormData.gender || null,
      birthday: profileFormData.birthday || null,
      email: profileFormData.email.trim(),
      phone: profileFormData.phone.trim() || null,
      address: profileFormData.address.trim() || null,
      status: profileFormData.status === 'true',
      remark: profileFormData.remark.trim() || null
    }

    // 根據角色添加特定資料
    if (isProfileStudent.value) {
      //updateData.grade = profileFormData.grade ? parseInt(profileFormData.grade) : null
      updateData.grade = profileFormData.grade || null
      updateData.enrollDate = profileFormData.enrollDate || null
      updateData.guardianName = profileFormData.guardianName.trim() || null
      updateData.guardianPhone = profileFormData.guardianPhone.trim() || null
    } else if (isProfileTeacher.value) {
      updateData.specialty = profileFormData.specialty.trim() || null
      updateData.hireDate = profileFormData.hireDate || null
    }

    console.log('準備更新個人資料:', updateData)

    const result = await updateMemberProfile(updateData)
    console.log('個人資料更新成功:', result)
    
    showToast(result.message || '個人資料更新成功', 'success')
    profileEditMode.value = false
    
    // 重新載入資料
    setTimeout(() => {
      loadMemberProfile(memberId)
      loadMemberTable() // 同時更新列表
    }, 800)

  } catch (error) {
    console.error('更新個人資料失敗:', error)
    
    let errorMessage = '更新個人資料失敗'
    if (error.response?.data?.message) {
      errorMessage = error.response.data.message
    } else if (error.message) {
      errorMessage = error.message
    }
    
    showToast(errorMessage, 'error')
  } finally {
    profileSubmitting.value = false
  }
}

// 確認刪除函數
async function confirmDelete(name, account, memberId) {
  console.log('確認刪除:', { name, account, memberId })
  
  let message = `確定要刪除此會員嗎？

姓名：${name}
帳號：${account}

⚠️ 此操作無法復原`

  try {
    const info = await getMemberDeleteInfo(memberId)
    if (info?.message) message = info.message
  } catch (e) {
    console.warn('取得刪除訊息失敗，使用預設訊息')
  }
  
  if (confirm(message)) {
    await deleteMemberAPI(memberId, name)
  }
}

// 執行刪除
async function deleteMemberAPI(memberId, memberName) {
  console.log('開始刪除會員:', memberId)

  try {
    const data = await deleteMember(memberId)
    console.log('刪除成功:', data)
    
    showToast(data.message || '會員已成功刪除', 'success')
    
    setTimeout(() => {
      console.log('重新載入會員列表')
      loadMemberTable()
    }, 1000)
  } catch (error) {
    console.error('刪除失敗:', error)
    showToast(error.response?.data?.message || error.message || '刪除失敗，請稍後再試', 'error')
  }
}

// 前往新增會員頁面
function goToAddMember() {
  openAddMemberModal()
}

// 開啟新增會員彈窗
function openAddMemberModal() {
  showAddMemberModal.value = true
  resetAddMemberForm()
}

// 關閉新增會員彈窗
function closeAddMemberModal() {
  showAddMemberModal.value = false
  resetAddMemberForm()
  clearAddMemberErrors()
}

// 重置新增會員表單
function resetAddMemberForm() {
  addMemberForm.account = ''
  addMemberForm.name = ''
  addMemberForm.gender = ''
  addMemberForm.birthday = ''
  addMemberForm.email = ''
  addMemberForm.phone = ''
  addMemberForm.address = ''
  addMemberForm.password = ''
  addMemberForm.confirmPassword = ''
  addMemberForm.role = 'student'
  addMemberForm.grade = ''
  addMemberForm.enrollDate = ''
  addMemberForm.guardianName = ''
  addMemberForm.guardianPhone = ''
  addMemberForm.specialty = ''
  addMemberForm.hireDate = ''
}

// 清除新增會員表單錯誤
function clearAddMemberErrors() {
  addMemberErrors.account = ''
  addMemberErrors.name = ''
  addMemberErrors.email = ''
  addMemberErrors.phone = ''
  addMemberErrors.role = ''
}

// 選擇身份
function selectRole(role) {
  addMemberForm.role = role
  if (role === 'student') {
    addMemberForm.specialty = ''
    addMemberForm.hireDate = ''
  } else if (role === 'teacher') {
    addMemberForm.grade = ''
    addMemberForm.enrollDate = ''
    addMemberForm.guardianName = ''
    addMemberForm.guardianPhone = ''
  }
}

// 檢查密碼強度
function checkPasswordStrength() {
  const password = addMemberForm.password
  passwordRequirements.length = password.length >= 8
  passwordRequirements.letter = /[a-zA-Z]/.test(password)
  passwordRequirements.number = /\d/.test(password)
}

// 檢查密碼確認
function checkPasswordMatch() {
  if (addMemberForm.confirmPassword && addMemberForm.password !== addMemberForm.confirmPassword) {
    passwordMatchError.value = '密碼確認不符'
  } else {
    passwordMatchError.value = ''
  }
}

// 驗證新增會員表單
function validateAddMemberForm() {
  let isValid = true
  clearAddMemberErrors()

  if (!addMemberForm.account.trim()) {
    addMemberErrors.account = '請輸入帳號'
    isValid = false
  } else if (addMemberForm.account.trim().length < 3) {
    addMemberErrors.account = '帳號至少需要3個字元'
    isValid = false
  }

  if (!addMemberForm.name.trim()) {
    addMemberErrors.name = '請輸入姓名'
    isValid = false
  }

  if (!addMemberForm.email.trim()) {
    addMemberErrors.email = '請輸入電子郵件'
    isValid = false
  } else {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(addMemberForm.email.trim())) {
      addMemberErrors.email = '請輸入有效的電子郵件格式'
      isValid = false
    }
  }

  if (!addMemberForm.password) {
    addMemberErrors.password = '請輸入密碼'
    isValid = false
  } else if (addMemberForm.password.length < 8) {
    addMemberErrors.password = '密碼至少需要8個字元'
    isValid = false
  }

  if (addMemberForm.phone.trim()) {
    const phoneRegex = /^09\d{8}$/
    if (!phoneRegex.test(addMemberForm.phone.trim())) {
      addMemberErrors.phone = '請輸入有效的手機號碼格式 (09xxxxxxxx)'
      isValid = false
    }
  }

  return isValid
}

// 簡化的新增會員處理
async function handleAddMember() {
  if (!validateAddMemberForm()) {
    showToast('請檢查並填寫所有必填欄位', 'error')
    return
  }

  addMemberLoading.value = true

  try {
    const memberData = {
      account: addMemberForm.account.trim(),
      name: addMemberForm.name.trim(),
      email: addMemberForm.email.trim(),
      phone: addMemberForm.phone.trim() || null,
      password: addMemberForm.password,
      role: addMemberForm.role,
      gender: addMemberForm.gender || null,
      birthday: addMemberForm.birthday || null,
      address: addMemberForm.address.trim() || null
    }

    if (addMemberForm.role === 'student') {
      memberData.grade = addMemberForm.grade || null
      memberData.enrollDate = addMemberForm.enrollDate || null
      memberData.guardianName = addMemberForm.guardianName.trim() || null
      memberData.guardianPhone = addMemberForm.guardianPhone.trim() || null
    } else if (addMemberForm.role === 'teacher') {
      memberData.specialty = addMemberForm.specialty.trim() || null
      memberData.hireDate = addMemberForm.hireDate || null
    }

    console.log('準備新增會員:', memberData)

    const result = await addMember(memberData)
    console.log('新增會員成功:', result)
    
    showToast(result.message || '會員新增成功！', 'success')
    closeAddMemberModal()
    setTimeout(() => loadMemberTable(), 1000)

  } catch (error) {
    console.error('新增會員失敗:', error)
    let errorMessage = '新增會員失敗'
    
    if (error.response?.data?.message) {
      errorMessage = error.response.data.message
      
      if (errorMessage.includes('帳號已存在')) {
        addMemberErrors.account = '此帳號已存在'
      } else if (errorMessage.includes('Email已被使用')) {
        addMemberErrors.email = '此Email已被使用'  
      }
    } else if (error.message) {
      errorMessage = error.message
    }
    
    showToast(errorMessage, 'error')
  } finally {
    addMemberLoading.value = false
  }
}

// 工具函數
function getGradeDisplay(member) {
  if (member.role !== 'student' || member.grade == null) {
    return '-'
  }
  
  const gradeNum = parseInt(member.grade)
  if (isNaN(gradeNum)) return '-'
  
  switch (gradeNum) {
    case 1: return '一年級'
    case 2: return '二年級'
    case 3: return '三年級'
    default: return gradeNum + '年級'
  }
}

function getStatusValue(status) {
  return status === true || status === 'true' || status === 1 || status === '1' || status === 'active'
}

function getVerifiedValue(verified) {
  return verified === true || verified === 'true' || verified === 1 || verified === '1' || verified === 'verified'
}

function getDisplayValue(key) {
  if (!currentProfileData.value) return ''
  
  const member = currentProfileData.value.member
  const student = currentProfileData.value.student
  const teacher = currentProfileData.value.teacher
  
  // 學生專屬欄位：優先從 student 表獲取
  if (member.role === 'student' && student && student.hasOwnProperty(key)) {
    return student[key]
  }
  
  // 教師專屬欄位：優先從 teacher 表獲取
  if (member.role === 'teacher' && teacher && teacher.hasOwnProperty(key)) {
    return teacher[key]
  }
  
  // 會員基本欄位：從 member 表獲取
  return member[key]
}

function getGradeText(grade) {
  if (!grade) return ''
  
  const gradeNum = parseInt(grade)
  if (isNaN(gradeNum)) return ''
  
  switch (gradeNum) {
    case 1: return '(一年級)'
    case 2: return '(二年級)' 
    case 3: return '(三年級)'
    default: return `(${gradeNum}年級)`
  }
}

function getProfileRoleBadgeClass() {
  const role = currentProfileData.value?.member?.role
  const baseClass = 'role-badge'
  
  switch (role) {
    case 'student':
      return `${baseClass} bg-blue-100 text-blue-800`
    case 'teacher':
      return `${baseClass} bg-green-100 text-green-800`
    default:
      return `${baseClass} bg-gray-100 text-gray-800`
  }
}

function getProfileRoleBadgeText() {
  const role = currentProfileData.value?.member?.role
  
  switch (role) {
    case 'student': return '學生'
    case 'teacher': return '老師'
    default: return role || '未知'
  }
}

function getProfileStatusDisplay() {
  const status = currentProfileData.value?.member?.status
  const isActive = status === true || status === 'true' || status === 1 || status === '1'
  
  return {
    text: isActive ? '啟用' : '停用',
    class: isActive ? 'text-green-600 font-medium' : 'text-red-600 font-medium'
  }
}

function getProfileVerifiedDisplay() {
  const verified = currentProfileData.value?.member?.verified
  const isVerified = verified === true || verified === 'true' || verified === 1 || verified === '1'
  
  return {
    text: isVerified ? '已驗證' : '未驗證',
    class: isVerified ? 'text-green-600 font-medium' : 'text-yellow-600 font-medium'
  }
}

function getGenderDisplay(gender) {
  return gender || '-'
}

function formatDate(dateString) {
  if (!dateString) return '-'
  
  try {
    const date = new Date(dateString)
    return date.toLocaleDateString('zh-TW')
  } catch (error) {
    return dateString
  }
}

function formatDateTime(dateString) {
  if (!dateString) return '-'
  
  try {
    const date = new Date(dateString)
    return date.toLocaleString('zh-TW')
  } catch (error) {
    return dateString
  }
}

// 頭像相關處理
function handleAvatarSuccess(message) {
  showToast(message, 'success')
  avatarVersion.value = Date.now()
  window.dispatchEvent(new CustomEvent('avatar-updated'))
}

function handleAvatarError(message) {
  showToast(message, 'error')
}

// Toast 訊息處理
const showToast = (message, type = 'info') => {
  const id = ++toastId.value
  toastMessages.value.push({
    id,
    text: message,
    type
  })
  setTimeout(() => removeToast(id), type === 'error' ? 5000 : 3000)
}

const removeToast = (id) => {
  const index = toastMessages.value.findIndex(msg => msg.id === id)
  if (index > -1) {
    toastMessages.value.splice(index, 1)
  }
}

// 填入測試資料（老師）
function fillTestData() {
  addMemberForm.role = 'teacher'
  
  addMemberForm.account = 'eeit202.05@gmail.com'
  addMemberForm.name = '張志葦'
  addMemberForm.gender = '男'
  addMemberForm.birthday = '1999-09-02'
  addMemberForm.email = 'eeit202.05@gmail.com'
  addMemberForm.phone = '0916642547'
  addMemberForm.address = '台北市大安區復興南路一段123號5樓'
  
  addMemberForm.password = 'z1588956'
  addMemberForm.confirmPassword = 'z1588956'
  
  addMemberForm.specialty = '資訊'
  addMemberForm.hireDate = '2025-09-05'
  
  addMemberForm.grade = ''
  addMemberForm.enrollDate = ''
  addMemberForm.guardianName = ''
  addMemberForm.guardianPhone = ''
  
  checkPasswordStrength()
  checkPasswordMatch()
  
  clearAddMemberErrors()
  passwordMatchError.value = ''
}

// 簡化的初始化函數
onMounted(async () => {
  console.log('=== MemberList 頁面載入開始 ===')
  
  const token = localStorage.getItem('jwtToken')
  
  if (!token) {
    console.log('沒有 Token，跳轉到登入頁面')
    showToast('請先登入', 'error')
    setTimeout(() => router.push('/login'), 2000)
    return
  }
  
  console.log('Token 存在，嘗試載入資料')
  await loadPermissions()
  await loadMemberTable()
  
  console.log('=== MemberList 頁面載入完成 ===')
})

async function loadPermissions() {
  try {
    console.log('=== 檢查用戶權限 ===')
    
    const hasManagePermission = hasPermission('user.manage')
    
    hasAddPermission.value = hasManagePermission
    hasDeletePermission.value = hasManagePermission
    
    console.log('user.manage 權限:', hasManagePermission)
    console.log('最終權限 - 新增:', hasAddPermission.value, '刪除:', hasDeletePermission.value)
    
  } catch (error) {
    console.error('權限檢查失敗:', error)
    hasAddPermission.value = false
    hasDeletePermission.value = false
  }
}
</script>

<style scoped>
.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #e5e7eb;
  border-top: 3px solid #3b82f6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.role-badge {
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 500;
}

.bg-blue-100 { background-color: #dbeafe; }
.text-blue-800 { color: #1e40af; }
.bg-green-100 { background-color: #dcfce7; }
.text-green-800 { color: #166534; }
.bg-gray-100 { background-color: #f3f4f6; }
.text-gray-800 { color: #1f2937; }

.text-green-600 { color: #16a34a; }
.text-red-600 { color: #dc2626; }
.text-yellow-600 { color: #ca8a04; }
.font-medium { font-weight: 500; }
</style>