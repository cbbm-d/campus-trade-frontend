<template>
  <div class="login-page">
    <!-- 左侧品牌区 -->
    <section class="brand-panel">
      <!-- 半透明圆形装饰 -->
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

    <!-- 右侧登录区 -->
    <section class="form-panel">
      <div class="login-card">
        <h2 class="card-title">欢迎回来</h2>
        <p class="card-desc">登录后即可发布和收藏商品</p>

        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          @keyup.enter="handleLogin"
        >
          <el-form-item label="账号" prop="username">
            <el-input
              v-model="form.username"
              placeholder="请输入用户名或邮箱"
              :prefix-icon="User"
              clearable
              autocomplete="username"
            />
          </el-form-item>

          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              show-password
              placeholder="请输入密码"
              :prefix-icon="Lock"
              autocomplete="current-password"
            />
          </el-form-item>

          <el-button
            class="login-btn"
            type="primary"
            :loading="loading"
            :disabled="loading"
            @click="handleLogin"
          >
            {{ loading ? '登录中...' : '登 录' }}
          </el-button>
        </el-form>

        <div class="card-footer">
          <span class="forgot" @click="handleForgot">忘记密码？</span>
          <span class="to-register">
            还没有账号？
            <router-link to="/auth/register">去注册</router-link>
          </span>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock } from '@element-plus/icons-vue'
import { login } from '@/api/auth'

const router = useRouter()

// 表单数据：字段严格对齐契约（username 可填用户名或邮箱）
const form = reactive({
  username: '',
  password: ''
})

// 表单校验规则
const rules = {
  username: [{ required: true, message: '请输入用户名或邮箱', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 50, message: '密码长度为 6~50 个字符', trigger: 'blur' }
  ]
}

const formRef = ref(null)
const loading = ref(false)

// 登录：校验 → 请求 → 存 token → 按 userType 分流
const handleLogin = async () => {
  if (loading.value) return

  // 1. 表单校验
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  loading.value = true
  try {
    // 2. 拦截器已剥壳，data 就是 { token, roleType, userInfo }
    const data = await login({
      username: form.username.trim(),
      password: form.password
    })

    // 3. 保存登录态
    localStorage.setItem('token', data.token)
    localStorage.setItem('userInfo', JSON.stringify(data.userInfo || {}))

    ElMessage.success('登录成功')

    // 4. 管理员去后台，普通用户去首页
    if (data.userInfo && data.userInfo.userType === 2) {
      router.push('/back/category')
    } else {
      router.push('/')
    }
  } catch (error) {
    // 5. 提示后端返回的 msg
    ElMessage.error(error?.message || '登录失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

// 忘记密码：契约里没有找回接口，只做提示
const handleForgot = () => {
  ElMessage.info('请联系管理员重置密码')
}
</script>

<style scoped lang="scss">
$primary: #4a90e2;

/* 整屏布局（fixed 是为了脱离全局 #app 的宽度限制） */
.login-page {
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

/* ============ 右侧登录区 ============ */
.form-panel {
  flex: 1 1 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px;
}

.login-card {
  width: 400px;
  max-width: 100%;
  padding: 40px 36px 32px;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 18px 48px rgba(16, 42, 74, 0.12);
  transition: box-shadow 0.3s ease, transform 0.3s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 24px 60px rgba(16, 42, 74, 0.18);
  }
}

.card-title {
  margin: 0 0 8px;
  font-size: 26px;
  font-weight: 600;
  color: #1f2d3d;
}

.card-desc {
  margin: 0 0 28px;
  font-size: 14px;
  color: #909399;
}

/* 输入框：高度 44px、圆角 8px、hover 边框变主色 */
:deep(.el-form-item) {
  margin-bottom: 20px;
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

/* 登录按钮 */
.login-btn {
  width: 100%;
  height: 44px;
  margin-top: 6px;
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

/* 卡片底部：忘记密码 / 去注册 */
.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 18px;
  font-size: 13px;
}

.forgot {
  color: #909399;
  cursor: pointer;
  transition: color 0.2s ease;

  &:hover {
    color: $primary;
  }
}

.to-register {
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

  .login-card {
    padding: 32px 24px 26px;
  }
}
</style>
