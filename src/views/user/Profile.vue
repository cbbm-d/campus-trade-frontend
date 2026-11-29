<template>
  <div
    v-loading="loading"
    element-loading-text="加载中..."
    class="profile-page"
  >
    <div class="page-inner">
      <!-- 顶部个人信息卡 -->
      <section class="profile-hero">
        <div class="avatar-box" @click="triggerAvatar">
          <el-avatar :size="96" :src="avatarUrl" class="avatar">
            {{ avatarText }}
          </el-avatar>

          <!-- hover 遮罩 -->
          <div class="avatar-mask">
            <el-icon><Camera /></el-icon>
            <span>更换头像</span>
          </div>

          <!-- 上传中 -->
          <div
            v-if="avatarUploading"
            v-loading="true"
            element-loading-background="rgba(0, 0, 0, 0.45)"
            class="avatar-uploading"
          ></div>
        </div>

        <div class="hero-info">
          <h1 class="hero-name">{{ user.nickname || user.username || '未登录' }}</h1>
          <p class="hero-school">{{ user.school || '未填写学校' }}</p>
          <el-tag :type="isAdmin ? 'danger' : 'primary'" effect="light" size="small">
            {{ roleText }}
          </el-tag>
        </div>

        <el-button class="edit-btn" @click="openEdit">编辑资料</el-button>
      </section>

      <!-- 基本信息 -->
      <section class="card">
        <h2 class="card-title">基本信息</h2>

        <el-descriptions :column="descColumn" border class="info-desc">
          <el-descriptions-item
            v-for="item in infoItems"
            :key="item.label"
            :label="item.label"
          >
            <span :class="{ 'empty-text': !item.value }">
              {{ item.value || '未填写' }}
            </span>
          </el-descriptions-item>
        </el-descriptions>
      </section>

      <!-- 账号安全 -->
      <section class="card">
        <div class="row-between">
          <div>
            <h2 class="card-title">账号安全</h2>
            <p class="row-tip">登录密码用于账号登录，忘记密码请联系管理员</p>
          </div>

          <el-button class="plain-action" @click="handleChangePassword">修改</el-button>
        </div>
      </section>

      <!-- 退出登录 -->
      <section class="card danger-card">
        <div class="row-between">
          <div>
            <h2 class="card-title">退出登录</h2>
            <p class="row-tip">退出后需要重新输入账号密码</p>
          </div>

          <el-button type="danger" plain class="logout-btn" @click="handleLogout">
            退出登录
          </el-button>
        </div>
      </section>
    </div>

    <!-- 头像选择 -->
    <input
      ref="fileInputRef"
      type="file"
      accept="image/jpeg,image/png,image/webp"
      class="hidden-input"
      @change="handleAvatarChange"
    />

    <!-- 编辑资料弹窗 -->
    <el-dialog
      v-model="editVisible"
      title="编辑资料"
      width="480px"
      :close-on-click-modal="false"
    >
      <!-- 契约没有用户更新接口，先如实告知 -->
      <el-alert
        class="edit-alert"
        type="warning"
        :closable="false"
        show-icon
        title="后端暂未提供资料更新接口，提交不会保存"
      />

      <el-form ref="editFormRef" :model="editForm" :rules="editRules" label-position="top">
        <el-form-item label="昵称" prop="nickname">
          <el-input v-model="editForm.nickname" maxlength="20" show-word-limit />
        </el-form-item>

        <el-form-item label="手机号" prop="phone">
          <el-input v-model="editForm.phone" maxlength="11" placeholder="请输入手机号" />
        </el-form-item>

        <el-form-item label="性别" prop="gender">
          <el-radio-group v-model="editForm.gender">
            <el-radio :value="1">男</el-radio>
            <el-radio :value="2">女</el-radio>
            <el-radio :value="0">保密</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="学校" prop="school">
          <el-input v-model="editForm.school" maxlength="30" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveProfile">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Camera } from '@element-plus/icons-vue'
import { getCurrentUser } from '@/api/auth'
import { uploadAvatar } from '@/api/file'
import { fileBaseUrl } from '@/config'

const router = useRouter()

// 先用登录时缓存的用户信息渲染，再请求最新数据
const readCache = () => {
  try {
    const raw = localStorage.getItem('userInfo')
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

const user = ref(readCache())
const loading = ref(false)

// 响应式描述列数
const descColumn = ref(window.innerWidth < 768 ? 1 : 2)
const handleResize = () => {
  descColumn.value = window.innerWidth < 768 ? 1 : 2
}

// ============ 加载用户信息 ============
const loadUser = async () => {
  loading.value = true
  try {
    const data = await getCurrentUser()
    if (data && typeof data === 'object') {
      user.value = { ...user.value, ...data }
      // 同步缓存，刷新时先显示
      localStorage.setItem('userInfo', JSON.stringify(user.value))
    }
  } catch (error) {
    ElMessage.error(error?.message || '个人信息加载失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

// ============ 展示字段 ============
const genderText = (gender) => {
  const map = { 0: '保密', 1: '男', 2: '女' }
  return map[gender] || ''
}

const formatDate = (value) => {
  if (!value) return ''
  return String(value).replace('T', ' ').slice(0, 10)
}

const infoItems = computed(() => [
  { label: '用户名', value: user.value.username },
  { label: '昵称', value: user.value.nickname },
  { label: '性别', value: user.value.genderDisplayName || genderText(user.value.gender) },
  { label: '手机号', value: user.value.phone },
  { label: '学校', value: user.value.school },
  { label: '注册时间', value: formatDate(user.value.createdAt) }
])

const isAdmin = computed(() => Number(user.value.userType) === 2)
const roleText = computed(
  () => user.value.userTypeDisplayName || (isAdmin.value ? '管理员' : '普通用户')
)

const avatarText = computed(() => (user.value.nickname || user.value.username || '用').slice(0, 1))

const avatarUrl = computed(() => {
  const path = user.value.avatar
  if (!path) return ''
  if (/^https?:\/\//.test(path)) return path
  return `${fileBaseUrl}${path.startsWith('/') ? '' : '/'}${path}`
})

// ============ 头像上传 ============
const fileInputRef = ref(null)
const avatarUploading = ref(false)

const triggerAvatar = () => {
  if (avatarUploading.value) return
  fileInputRef.value?.click()
}

const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

const handleAvatarChange = async (event) => {
  const file = event.target.files?.[0]
  // 允许重复选择同一文件
  event.target.value = ''
  if (!file) return

  if (!allowedTypes.includes(file.type)) {
    ElMessage.warning('仅支持 jpg、png、webp 格式的图片')
    return
  }

  if (file.size > 5 * 1024 * 1024) {
    ElMessage.warning('图片大小不能超过 5MB')
    return
  }

  avatarUploading.value = true
  try {
    const data = await uploadAvatar(file)
    if (!data?.filePath) {
      ElMessage.error('头像上传失败，请稍后重试')
      return
    }

    // 契约没有更新用户接口，这里只更新本地展示与缓存
    user.value = { ...user.value, avatar: data.filePath }
    localStorage.setItem('userInfo', JSON.stringify(user.value))
    ElMessage.success('头像已更新')
  } catch (error) {
    ElMessage.error(error?.message || '头像上传失败，请稍后重试')
  } finally {
    avatarUploading.value = false
  }
}

// ============ 编辑资料 ============
const editVisible = ref(false)
const editFormRef = ref(null)
const editForm = reactive({
  nickname: '',
  phone: '',
  gender: 0,
  school: ''
})

const editRules = {
  nickname: [{ max: 20, message: '昵称最多 20 个字符', trigger: 'blur' }],
  phone: [{ pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }]
}

const openEdit = () => {
  editForm.nickname = user.value.nickname || ''
  editForm.phone = user.value.phone || ''
  editForm.gender = user.value.gender ?? 0
  editForm.school = user.value.school || ''
  editVisible.value = true
}

const handleSaveProfile = async () => {
  try {
    await editFormRef.value.validate()
  } catch {
    return
  }

  // 契约无更新用户接口，不做假提交
  ElMessage.warning('后端暂未提供资料更新接口，修改未保存')
}

// ============ 修改密码 / 退出 ============
const handleChangePassword = async () => {
  try {
    await ElMessageBox.alert('请联系管理员重置密码', '修改密码', {
      confirmButtonText: '知道了'
    })
  } catch {
    // 关闭弹窗
  }
}

const handleLogout = async () => {
  try {
    await ElMessageBox.confirm('退出后需要重新登录，确定退出？', '退出登录', {
      type: 'warning',
      confirmButtonText: '确定退出',
      cancelButtonText: '取消'
    })
  } catch {
    return
  }

  localStorage.removeItem('token')
  localStorage.removeItem('userInfo')
  user.value = {}
  ElMessage.success('已退出登录')
  router.push('/auth/login')
}

onMounted(() => {
  loadUser()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped lang="scss">
$primary: #4a90e2;

.profile-page {
  padding: 20px;
  box-sizing: border-box;
  background: #f5f7fb;
  color: #303133;
  font-size: 14px;
  text-align: left;
}

.page-inner {
  max-width: 1000px;
  margin: 0 auto;
}

/* ============ 顶部信息卡 ============ */
.profile-hero {
  display: flex;
  align-items: center;
  gap: 20px;
  height: 180px;
  padding: 0 32px;
  border-radius: 16px;
  background: linear-gradient(135deg, #3a7bd5 0%, #4a90e2 55%, #63a4ef 100%);
  box-shadow: 0 10px 24px rgba(58, 123, 213, 0.25);
}

.avatar-box {
  position: relative;
  flex-shrink: 0;
  width: 96px;
  height: 96px;
  border-radius: 50%;
  cursor: pointer;
  overflow: hidden;

  &:hover .avatar-mask {
    opacity: 1;
  }
}

.avatar {
  border: 3px solid #fff;
  background: rgba(255, 255, 255, 0.25);
  color: #fff;
  font-size: 32px;
}

.avatar-mask {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.5);
  color: #fff;
  font-size: 12px;
  opacity: 0;
  transition: opacity 0.25s ease;

  .el-icon {
    font-size: 20px;
  }
}

.avatar-uploading {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.45);
}

.hero-info {
  flex: 1;
  min-width: 0;
}

.hero-name {
  margin: 0 0 6px;
  overflow: hidden;
  color: #fff;
  font-size: 24px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hero-school {
  margin: 0 0 10px;
  color: rgba(255, 255, 255, 0.85);
  font-size: 13px;
}

.edit-btn {
  flex-shrink: 0;
  border-radius: 8px;
  --el-button-text-color: #fff;
  --el-button-bg-color: transparent;
  --el-button-border-color: rgba(255, 255, 255, 0.7);
  --el-button-hover-text-color: #{$primary};
  --el-button-hover-bg-color: #fff;
  --el-button-hover-border-color: #fff;
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 18px rgba(0, 0, 0, 0.16);
  }
}

/* ============ 卡片 ============ */
.card {
  margin-top: 16px;
  padding: 24px;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 2px 10px rgba(16, 42, 74, 0.05);
}

.card-title {
  margin: 0 0 14px;
  padding-left: 10px;
  border-left: 3px solid $primary;
  color: #1f2d3d;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.2;
}

.info-desc {
  :deep(.el-descriptions__label.is-bordered-label) {
    min-width: 90px;
    background: #f7f9fc;
    color: #606266;
    font-weight: 400;
  }

  :deep(.el-descriptions__content) {
    color: #303133;
  }
}

.empty-text {
  color: #a8abb2;
}

/* ============ 安全 / 退出 ============ */
.row-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.row-tip {
  margin: 0;
  color: #909399;
  font-size: 13px;
}

.row-between .card-title {
  margin-bottom: 8px;
}

.plain-action {
  flex-shrink: 0;
  border-radius: 8px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 14px rgba(74, 144, 226, 0.2);
  }
}

.danger-card {
  border: 1px solid #fde2e2;
}

.logout-btn {
  flex-shrink: 0;
  border-radius: 8px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 14px rgba(245, 108, 108, 0.2);
  }
}

/* ============ 弹窗 ============ */
.edit-alert {
  margin-bottom: 16px;
  border-radius: 8px;
}

:deep(.el-form-item__label) {
  padding-bottom: 6px;
}

:deep(.el-input__wrapper) {
  border-radius: 8px;
}

:deep(.el-dialog) {
  border-radius: 12px;
}

.hidden-input {
  display: none;
}

/* ============ 响应式 ============ */
@media (max-width: 767px) {
  .profile-page {
    padding: 12px;
  }

  .profile-hero {
    flex-direction: column;
    align-items: flex-start;
    height: auto;
    padding: 20px;
    gap: 14px;
  }

  .hero-info {
    width: 100%;
  }

  .hero-name {
    font-size: 20px;
  }

  .edit-btn {
    width: 100%;
  }

  .card {
    padding: 16px;
  }

  .row-between {
    align-items: flex-start;
  }
}
</style>
