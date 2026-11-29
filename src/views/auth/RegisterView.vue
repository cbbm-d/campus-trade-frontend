<template>
  <div class="register-page">
    <!-- 左侧品牌区（与登录页保持一致） -->
    <section class="brand-panel">
      <span class="deco deco-1"></span>
      <span class="deco deco-2"></span>
      <span class="deco deco-3"></span>
      <span class="deco deco-4"></span>

      <div class="brand-content">
        <h1 class="brand-title">校园二手交易</h1>
        <p class="brand-subtitle">让闲置流动起来</p>
        <ul class="brand-points">
          <li><i class="point-dot"></i>真实学生</li>
          <li><i class="point-dot"></i>当面交易</li>
          <li><i class="point-dot"></i>免费发布</li>
        </ul>
      </div>
    </section>

    <!-- 右侧注册区 -->
    <section class="form-panel">
      <div class="card-anim">
        <div class="register-card">
          <h2 class="card-title">创建账号</h2>
          <p class="card-desc">加入校园二手交易社区</p>

          <el-form
            ref="formRef"
            :model="form"
            :rules="rules"
            label-position="top"
            @keyup.enter="handleRegister"
          >
            <!-- 必填信息：两列布局 -->
            <el-row :gutter="16">
              <el-col :xs="24" :sm="12">
                <el-form-item label="用户名" prop="username">
                  <el-input
                    v-model="form.username"
                    placeholder="3~50 位字母、数字或下划线"
                    :prefix-icon="User"
                    clearable
                    autocomplete="username"
                  />
                </el-form-item>
              </el-col>

              <el-col :xs="24" :sm="12">
                <el-form-item label="邮箱" prop="email">
                  <el-input
                    v-model="form.email"
                    placeholder="请输入邮箱"
                    :prefix-icon="Message"
                    clearable
                    autocomplete="email"
                  />
                </el-form-item>
              </el-col>

              <el-col :xs="24" :sm="12">
                <el-form-item label="密码" prop="password">
                  <el-input
                    v-model="form.password"
                    type="password"
                    show-password
                    placeholder="6~50 位密码"
                    :prefix-icon="Lock"
                    autocomplete="new-password"
                  />
                </el-form-item>
              </el-col>

              <el-col :xs="24" :sm="12">
                <el-form-item label="确认密码" prop="confirmPassword">
                  <el-input
                    v-model="form.confirmPassword"
                    type="password"
                    show-password
                    placeholder="请再次输入密码"
                    :prefix-icon="Lock"
                    autocomplete="new-password"
                  />
                </el-form-item>
              </el-col>
            </el-row>

            <!-- 选填信息分隔 -->
            <el-divider>以下为选填信息</el-divider>

            <el-row :gutter="16">
              <el-col :xs="24" :sm="12">
                <el-form-item label="昵称" prop="nickname">
                  <el-input
                    v-model="form.nickname"
                    placeholder="请输入昵称（选填）"
                    :prefix-icon="Avatar"
                    clearable
                  />
                </el-form-item>
              </el-col>

              <el-col :xs="24" :sm="12">
                <el-form-item label="手机号" prop="phone">
                  <el-input
                    v-model="form.phone"
                    placeholder="请输入手机号（选填）"
                    :prefix-icon="Phone"
                    clearable
                    maxlength="11"
                  />
                </el-form-item>
              </el-col>

              <el-col :span="24">
                <el-form-item label="性别" prop="gender">
                  <el-radio-group v-model="form.gender">
                    <el-radio :value="1">男</el-radio>
                    <el-radio :value="2">女</el-radio>
                    <el-radio :value="0">保密</el-radio>
                  </el-radio-group>
                </el-form-item>
              </el-col>
            </el-row>

            <!-- 用户协议 -->
            <el-checkbox v-model="agreed" class="agreement">
              我已阅读并同意《用户协议》
            </el-checkbox>

            <el-button
              class="register-btn"
              type="primary"
              :loading="loading"
              :disabled="!canSubmit"
              @click="handleRegister"
            >
              {{ loading ? '注册中...' : '注 册' }}
            </el-button>
          </el-form>

          <div class="card-footer">
            已有账号？
            <router-link to="/auth/login">去登录</router-link>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, Message, Avatar, Phone } from '@element-plus/icons-vue'
import { register } from '@/api/auth'

const router = useRouter()

const formRef = ref(null)
const loading = ref(false)
const agreed = ref(false)

// 表单数据：字段严格对齐契约，gender 用 0/1/2 枚举
const form = reactive({
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
  nickname: '',
  phone: '',
  gender: 0
})

// 确认密码：必须与密码一致
const validateConfirmPassword = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请再次输入密码'))
    return
  }
  if (value !== form.password) {
    callback(new Error('两次输入的密码不一致'))
    return
  }
  callback()
}

// 手机号：选填，为空时跳过校验
const validatePhone = (rule, value, callback) => {
  if (!value) {
    callback()
    return
  }
  if (!/^1[3-9]\d{9}$/.test(value)) {
    callback(new Error('请输入正确的手机号'))
    return
  }
  callback()
}

// 每个字段都配有校验规则
const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    {
      pattern: /^[a-zA-Z0-9_]{3,50}$/,
      message: '3~50 位字母、数字或下划线',
      trigger: 'blur'
    }
  ],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' },
    { max: 100, message: '邮箱不能超过 100 个字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 50, message: '密码长度为 6~50 个字符', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, validator: validateConfirmPassword, trigger: 'blur' }
  ],
  nickname: [{ max: 50, message: '昵称不能超过 50 个字符', trigger: 'blur' }],
  phone: [{ validator: validatePhone, trigger: 'blur' }],
  gender: [{ required: false }]
}

// 未勾选协议时禁止提交
const canSubmit = computed(() => agreed.value)

// 注册：校验 → 请求 → 成功跳登录
const handleRegister = async () => {
  if (loading.value) return

  if (!agreed.value) {
    ElMessage.warning('请先阅读并同意《用户协议》')
    return
  }

  // 1. 表单校验
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  loading.value = true
  try {
    // 2. 拦截器已剥壳，返回的就是新建用户数据
    await register({
      username: form.username.trim(),
      email: form.email.trim(),
      password: form.password,
      confirmPassword: form.confirmPassword,
      nickname: form.nickname.trim() || undefined,
      phone: form.phone.trim() || undefined,
      gender: form.gender
    })

    // 3. 成功提示后 1 秒跳登录页
    ElMessage.success('注册成功，请登录')
    setTimeout(() => {
      router.push('/auth/login')
    }, 1000)
  } catch (error) {
    // 4. 提示后端返回的 msg
    ElMessage.error(error?.message || '注册失败，请稍后重试')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped lang="scss">
$primary: #4a90e2;

/* 整屏布局（fixed 脱离全局 #app 宽度限制） */
.register-page {
  position: fixed;
  inset: 0;
  display: flex;
  overflow: auto;
  background: #f5f7fb;
  text-align: left;
}

/* ============ 左侧品牌区 ============ */
.brand-panel {
  position: relative;
  flex: 1 1 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  padding: 60px;
  background: linear-gradient(135deg, #0b2a4a 0%, #124273 48%, #1a5f9e 100%);
  color: #fff;
}

.brand-content {
  position: relative;
  z-index: 2;
}

.brand-title {
  margin: 0 0 16px;
  font-size: 52px;
  font-weight: 700;
  letter-spacing: 4px;
  line-height: 1.2;
  color: #fff;
}

.brand-subtitle {
  margin: 0 0 40px;
  font-size: 20px;
  letter-spacing: 6px;
  color: rgba(255, 255, 255, 0.78);
}

.brand-points {
  display: flex;
  gap: 28px;
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    display: flex;
    align-items: center;
    font-size: 15px;
    color: rgba(255, 255, 255, 0.88);
  }

  .point-dot {
    width: 8px;
    height: 8px;
    margin-right: 8px;
    border-radius: 50%;
    background: #7fc4ff;
    box-shadow: 0 0 10px rgba(127, 196, 255, 0.8);
  }
}

/* 半透明圆形装饰 + 缓慢浮动 */
.deco {
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.07);
  pointer-events: none;
}

.deco-1 {
  top: -90px;
  left: -70px;
  width: 320px;
  height: 320px;
  animation: float 9s ease-in-out infinite;
}

.deco-2 {
  right: -60px;
  bottom: -110px;
  width: 380px;
  height: 380px;
  background: rgba(255, 255, 255, 0.05);
  animation: float 11s ease-in-out infinite reverse;
}

.deco-3 {
  top: 22%;
  right: 16%;
  width: 120px;
  height: 120px;
  background: rgba(127, 196, 255, 0.14);
  animation: float 7s ease-in-out infinite;
}

.deco-4 {
  bottom: 16%;
  left: 10%;
  width: 70px;
  height: 70px;
  background: rgba(255, 255, 255, 0.1);
  animation: float 8s ease-in-out infinite reverse;
}

@keyframes float {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-18px);
  }
}

/* ============ 右侧注册区 ============ */
.form-panel {
  flex: 1 1 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px;
}

/* 进场动画放在外层，避免覆盖卡片自身的 hover transform */
.card-anim {
  animation: cardIn 0.4s ease both;
}

@keyframes cardIn {
  from {
    opacity: 0;
    transform: translateY(24px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.register-card {
  width: 460px;
  max-width: 100%;
  max-height: calc(100vh - 80px);
  overflow-y: auto;
  padding: 36px 36px 28px;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 18px 48px rgba(16, 42, 74, 0.12);
  transition: box-shadow 0.3s ease, transform 0.3s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 24px 60px rgba(16, 42, 74, 0.18);
  }

  /* 细滚动条 */
  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-thumb {
    background: #dcdfe6;
    border-radius: 3px;
  }
}

.card-title {
  margin: 0 0 8px;
  font-size: 26px;
  font-weight: 600;
  color: #1f2d3d;
}

.card-desc {
  margin: 0 0 24px;
  font-size: 14px;
  color: #909399;
}

/* 输入框：高度 44px、圆角 8px、hover 边框变主色 */
:deep(.el-form-item) {
  margin-bottom: 18px;
}

:deep(.el-form-item__label) {
  padding-bottom: 6px;
  font-size: 14px;
  color: #303133;
}

:deep(.el-input__wrapper) {
  height: 44px;
  padding: 0 12px;
  border-radius: 8px;
  box-shadow: 0 0 0 1px #dcdfe6 inset;
  transition: box-shadow 0.25s ease;
}

:deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px $primary inset;
}

:deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px $primary inset, 0 0 0 3px rgba(74, 144, 226, 0.15);
}

:deep(.el-input__prefix) {
  color: #a8abb2;
}

/* 分割线 */
:deep(.el-divider) {
  margin: 8px 0 22px;
}

:deep(.el-divider__text) {
  padding: 0 12px;
  font-size: 13px;
  color: #909399;
  background: #fff;
}

/* 性别单选 */
:deep(.el-radio-group) {
  display: flex;
  gap: 20px;
  height: 44px;
  align-items: center;
}

:deep(.el-radio) {
  margin-right: 0;
}

/* 协议勾选 */
.agreement {
  margin: 4px 0 18px;
  font-size: 13px;
  color: #606266;

  :deep(.el-checkbox__label) {
    font-size: 13px;
    color: #606266;
  }
}

/* 注册按钮 */
.register-btn {
  width: 100%;
  height: 44px;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  letter-spacing: 2px;
  --el-button-bg-color: #{$primary};
  --el-button-border-color: #{$primary};
  --el-button-hover-bg-color: #357abd;
  --el-button-hover-border-color: #357abd;
  --el-button-active-bg-color: #2f6da8;
  --el-button-active-border-color: #2f6da8;
  transition: transform 0.25s ease, box-shadow 0.25s ease;

  &:not(.is-disabled):hover {
    transform: translateY(-1px);
    box-shadow: 0 8px 20px rgba(74, 144, 226, 0.35);
  }
}

/* 底部去登录 */
.card-footer {
  margin-top: 18px;
  font-size: 13px;
  text-align: center;
  color: #909399;

  a {
    color: $primary;
    font-weight: 500;
    text-decoration: none;
    transition: opacity 0.2s ease;

    &:hover {
      opacity: 0.75;
    }
  }
}

/* ============ 窄屏适配 ============ */
@media (max-width: 768px) {
  .brand-panel {
    display: none;
  }

  .form-panel {
    flex: 1 1 100%;
  }

  .register-card {
    max-height: none;
    padding: 30px 24px 24px;
  }
}
</style>
