<template>
  <div class="backend-layout">
    <!-- 左侧菜单 -->
    <aside class="sidebar">
      <div class="logo">
        <span class="logo-mark">校</span>
        <div class="logo-text">
          <strong>校园二手交易</strong>
          <small>管理后台</small>
        </div>
      </div>

      <el-menu :default-active="activeMenu" router class="sidebar-menu">
        <el-menu-item index="/back/category">
          <el-icon><Menu /></el-icon>
          <span>分类管理</span>
        </el-menu-item>
        <el-menu-item index="/back/products">
          <el-icon><Goods /></el-icon>
          <span>商品审核</span>
        </el-menu-item>
      </el-menu>
    </aside>

    <!-- 右侧主体 -->
    <div class="main">
      <header class="navbar">
        <div class="navbar-title">{{ pageTitle }}</div>

        <div class="navbar-user">
          <el-avatar :size="30" class="avatar">{{ avatarText }}</el-avatar>
          <span class="username">{{ displayName }}</span>
          <el-button link type="primary" @click="handleLogout">退出登录</el-button>
        </div>
      </header>

      <main class="content">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Menu, Goods } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()

// 从本地登录态里取当前管理员信息
const userInfo = computed(() => {
  try {
    return JSON.parse(localStorage.getItem('userInfo') || '{}')
  } catch {
    return {}
  }
})

const displayName = computed(
  () => userInfo.value.nickname || userInfo.value.username || '管理员'
)
const avatarText = computed(() => displayName.value.slice(0, 1))
const activeMenu = computed(() => route.path)
const pageTitle = computed(() => route.meta.title || '管理后台')

// 退出登录：清空登录态后回登录页
const handleLogout = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('userInfo')
  ElMessage.success('已退出登录')
  router.push('/auth/login')
}
</script>

<style scoped lang="scss">
/* fixed 脱离全局 #app 的宽度限制 */
.backend-layout {
  position: fixed;
  inset: 0;
  display: flex;
  overflow: hidden;
  background: #f5f7fb;
  font-size: 14px;
  text-align: left;
}

/* ============ 侧边栏 ============ */
.sidebar {
  display: flex;
  flex-direction: column;
  width: 220px;
  flex-shrink: 0;
  background: linear-gradient(180deg, #0b2a4a 0%, #123f6d 100%);
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 20px 18px;
  color: #fff;
}

.logo-mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: #4a90e2;
  font-size: 18px;
  font-weight: 700;
}

.logo-text {
  display: flex;
  flex-direction: column;
  line-height: 1.3;

  strong {
    font-size: 15px;
    letter-spacing: 1px;
  }

  small {
    font-size: 12px;
    color: rgba(255, 255, 255, 0.55);
  }
}

.sidebar-menu {
  flex: 1;
  border-right: none;
  background: transparent;

  :deep(.el-menu-item) {
    height: 46px;
    margin: 4px 12px;
    border-radius: 8px;
    color: rgba(255, 255, 255, 0.72);
    transition: background-color 0.25s ease, color 0.25s ease;

    &:hover {
      background: rgba(255, 255, 255, 0.08);
      color: #fff;
    }

    &.is-active {
      background: #4a90e2;
      color: #fff;
    }
  }
}

/* ============ 右侧主体 ============ */
.main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.navbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 60px;
  flex-shrink: 0;
  padding: 0 24px;
  background: #fff;
  box-shadow: 0 1px 4px rgba(16, 42, 74, 0.06);
}

.navbar-title {
  font-size: 16px;
  font-weight: 600;
  color: #1f2d3d;
}

.navbar-user {
  display: flex;
  align-items: center;
  gap: 10px;
}

.avatar {
  background: #4a90e2;
  color: #fff;
  font-size: 14px;
}

.username {
  font-size: 14px;
  color: #303133;
}

.content {
  flex: 1;
  overflow: auto;
  padding: 20px;
}
</style>
