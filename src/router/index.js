import { createRouter, createWebHistory } from 'vue-router'
import { h } from 'vue'
import { ElMessage } from 'element-plus'
import BackendLayout from '../components/BackendLayout.vue'
import FrontendLayout from '../components/FrontendLayout.vue'

// 临时占位：对应页面生成后即可删除
const Placeholder = {
  name: 'Placeholder',
  render: () =>
    h(
      'div',
      { style: 'padding: 120px 20px; text-align: center; font-size: 16px; color: #909399' },
      '页面开发中，敬请期待…'
    )
}

// 路由配置
const routes = [
  {
    path: '/auth',
    children: [
      {
        path: 'login',
        name: 'Login',
        component: () => import('@/views/auth/LoginView.vue')
      },
      {
        path: 'register',
        name: 'Register',
        component: () => import('@/views/auth/RegisterView.vue')
      }
    ]
  },
  {
    // C 端统一外壳：顶部导航 + 内容 + 页脚
    path: '/',
    component: FrontendLayout,
    children: [
      {
        path: '',
        name: 'Home',
        component: () => import('@/views/user/Home.vue')
      },
      {
        path: 'product/:id',
        name: 'ProductDetail',
        component: () => import('@/views/user/ProductDetail.vue')
      },
      {
        path: 'publish',
        name: 'PublishProduct',
        component: () => import('@/views/user/PublishProduct.vue')
      },
      {
        path: 'mine',
        name: 'MyProducts',
        component: () => import('@/views/user/MyProducts.vue')
      },
      {
        path: 'profile',
        name: 'Profile',
        component: () => import('@/views/user/Profile.vue')
      },
      {
        path: 'assistant',
        name: 'AiAssistant',
        component: () => import('@/views/user/AiAssistant.vue')
      }
    ]
  },
  {
    path: '/back',
    redirect: '/back/category',
    component: BackendLayout,
    children: [
      {
        path: 'category',
        name: 'CategoryManage',
        component: () => import('@/views/admin/CategoryManage.vue'),
        meta: { title: '分类管理', requiresAdmin: true }
      },
      {
        path: 'products',
        name: 'ProductReview',
        component: () => import('@/views/admin/ProductReview.vue'),
        meta: { title: '商品审核', requiresAdmin: true }
      }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'Placeholder',
    component: Placeholder
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 后台页面仅管理员可进入，普通用户直接跳回首页
router.beforeEach((to) => {
  if (!to.meta?.requiresAdmin) return true

  let userInfo = {}
  try {
    userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}')
  } catch {
    userInfo = {}
  }

  if (Number(userInfo.userType) === 2) return true

  ElMessage.warning('无权限访问后台管理')
  return { path: '/', replace: true }
})

export default router
