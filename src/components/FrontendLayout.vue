<template>
  <div class="front-layout">
    <!-- 顶部导航 -->
    <header class="navbar">
      <div class="nav-inner">
        <div class="logo" @click="router.push('/')">
          <div class="logo-icon">
            <el-icon><Shop /></el-icon>
          </div>
          <span class="logo-text">校园二手交易</span>
        </div>

        <nav class="nav-links">
          <router-link
            v-for="link in links"
            :key="link.path"
            :to="link.path"
            class="nav-link"
            :class="{ active: isActive(link.path) }"
          >
            {{ link.label }}
          </router-link>
        </nav>

        <div class="nav-right">
          <!-- 已登录 -->
          <el-dropdown v-if="isLogin" trigger="click" @command="handleCommand">
            <div class="user-entry">
              <el-avatar :size="32" :src="avatarUrl" class="user-avatar">
                {{ avatarText }}
              </el-avatar>
              <span class="user-name">{{ displayName }}</span>
              <el-icon class="arrow-icon"><ArrowDown /></el-icon>
            </div>

            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">个人中心</el-dropdown-item>
                <el-dropdown-item command="mine">我的闲置</el-dropdown-item>
                <el-dropdown-item command="publish">发布闲置</el-dropdown-item>
                <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>

          <!-- 未登录 -->
          <template v-else>
            <el-button text class="login-btn" @click="router.push('/auth/login')">
              登录
            </el-button>
            <el-button type="primary" class="register-btn" @click="router.push('/auth/register')">
              注册
            </el-button>
          </template>
        </div>
      </div>
    </header>

    <!-- 页面内容 -->
    <main class="layout-main">
      <router-view />
    </main>

    <footer class="layout-footer">
      校园二手交易平台 · 让闲置流动起来
    </footer>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Shop, ArrowDown } from '@element-plus/icons-vue'
import { fileBaseUrl } from '@/config'

const route = useRoute()
const router = useRouter()

const links = [
  { path: '/', label: '首页' },
  { path: '/publish', label: '发布闲置' },
  { path: '/mine', label: '我的闲置' },
  { path: '/assistant', label: 'AI 助手' }
]

// 登录态从 localStorage 读取，路由变化后刷新
const token = ref(localStorage.getItem('token') || '')
const userInfo = ref(readCache())

function readCache() {
  try {
    const raw = localStorage.getItem('userInfo')
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

watch(
  () => route.fullPath,
  () => {
    token.value = localStorage.getItem('token') || ''
    userInfo.value = readCache()
  }
)

const isLogin = computed(() => !!token.value)

const displayName = computed(
  () => userInfo.value.nickname || userInfo.value.username || '我的账号'
)

const avatarText = computed(() => (displayName.value || '用').slice(0, 1))

const avatarUrl = computed(() => {
  const path = userInfo.value.avatar
  if (!path) return ''
  if (/^https?:\/\//.test(path)) return path
  return `${fileBaseUrl}${path.startsWith('/') ? '' : '/'}${path}`
})

const isActive = (path) => {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}

const handleCommand = async (command) => {
  if (command === 'logout') {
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
    token.value = ''
    userInfo.value = {}
    ElMessage.success('已退出登录')
    router.push('/auth/login')
    return
  }

  const pathMap = {
    profile: '/profile',
    mine: '/mine',
    publish: '/publish'
  }

  if (pathMap[command]) {
    router.push(pathMap[command])
  }
}
</script>

<style scoped lang="scss">
$primary: #4a90e2;

.front-layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #f5f7fb;
}

/* ============ 导航 ============ */
.navbar {
  position: sticky;
  top: 0;
  z-index: 100;
  background: #fff;
  box-shadow: 0 2px 10px rgba(16, 42, 74, 0.06);
}

.nav-inner {
  display: flex;
  align-items: center;
  gap: 24px;
  max-width: 1200px;
  height: 64px;
  margin: 0 auto;
  padding: 0 20px;
  box-sizing: border-box;
}

.logo {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 10px;
  cursor: pointer;

  &:hover .logo-icon {
    transform: rotate(-8deg) scale(1.06);
  }
}

.logo-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(135deg, #3a7bd5, #63a4ef);
  color: #fff;
  font-size: 19px;
  transition: transform 0.25s ease;
}

.logo-text {
  color: #1f2d3d;
  font-size: 17px;
  font-weight: 700;
  white-space: nowrap;
}

.nav-links {
  display: flex;
  flex: 1;
  gap: 6px;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.nav-link {
  flex-shrink: 0;
  padding: 8px 14px;
  border-radius: 8px;
  color: #4a4f57;
  font-size: 14px;
  text-decoration: none;
  white-space: nowrap;
  transition: color 0.2s ease, background-color 0.2s ease;

  &:hover {
    background: #f0f6ff;
    color: $primary;
  }

  &.active {
    background: #f0f6ff;
    color: $primary;
    font-weight: 600;
  }
}

.nav-right {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 8px;
}

.user-entry {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 8px;
  border-radius: 20px;
  cursor: pointer;
  transition: background-color 0.2s ease;

  &:hover {
    background: #f5f7fb;
  }
}

.user-avatar {
  background: $primary;
  color: #fff;
  font-size: 13px;
}

.user-name {
  max-width: 100px;
  overflow: hidden;
  color: #303133;
  font-size: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.arrow-icon {
  color: #a8abb2;
  font-size: 12px;
}

.login-btn {
  font-size: 14px;
}

.register-btn {
  border-radius: 8px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 6px 14px rgba(74, 144, 226, 0.3);
  }
}

/* ============ 内容 / 页脚 ============ */
.layout-main {
  flex: 1;
}

.layout-footer {
  padding: 20px;
  border-top: 1px solid #eef1f6;
  background: #fff;
  color: #a8abb2;
  font-size: 12px;
  text-align: center;
}

/* ============ 响应式 ============ */
@media (max-width: 767px) {
  .nav-inner {
    gap: 12px;
    padding: 0 12px;
  }

  .logo-icon {
    width: 32px;
    height: 32px;
    font-size: 17px;
  }

  .logo-text {
    display: none;
  }

  .nav-link {
    padding: 7px 10px;
    font-size: 13px;
  }

  .user-name,
  .arrow-icon {
    display: none;
  }

  .login-btn,
  .register-btn {
    padding: 8px 10px;
    font-size: 13px;
  }
}
</style>
