<template>
  <div
    v-loading="loading"
    element-loading-text="加载中..."
    class="detail-page"
  >
    <div class="page-inner">
      <!-- 返回 + 面包屑 -->
      <div class="page-head">
        <el-button class="back-btn" text :icon="ArrowLeft" @click="goBack">返回</el-button>

        <el-breadcrumb separator="/">
          <el-breadcrumb-item :to="{ path: '/' }">首页</el-breadcrumb-item>
          <el-breadcrumb-item v-if="product?.categoryName">
            {{ product.categoryName }}
          </el-breadcrumb-item>
          <el-breadcrumb-item>
            <span class="crumb-current">{{ product?.title || '商品详情' }}</span>
          </el-breadcrumb-item>
        </el-breadcrumb>
      </div>

      <!-- 错误 / 不存在 / 已下架 -->
      <div v-if="!loading && pageState !== 'ok'" class="card state-card">
        <el-empty :description="stateText">
          <el-button v-if="pageState === 'error'" type="primary" @click="loadDetail">
            重新加载
          </el-button>
          <el-button :type="pageState === 'error' ? 'default' : 'primary'" @click="goHome">
            返回首页
          </el-button>
        </el-empty>
      </div>

      <template v-else-if="product">
        <el-alert
          v-if="ownerStatusTip"
          class="owner-status-bar"
          :title="ownerStatusTip"
          type="warning"
          :closable="false"
          show-icon
        />

        <el-row :gutter="20">
          <!-- 左栏：图片画廊 -->
          <el-col :xs="24" :sm="24" :md="10" :lg="10">
            <div class="card gallery-card">
              <div class="main-image">
                <el-image
                  v-if="mainImage"
                  :src="mainImage"
                  :preview-src-list="images"
                  :initial-index="activeIndex"
                  fit="contain"
                  class="preview-img"
                  hide-on-click-modal
                >
                  <template #error>
                    <div class="image-fallback">
                      <el-icon><Picture /></el-icon>
                      <span>图片加载失败</span>
                    </div>
                  </template>
                </el-image>

                <div v-else class="image-fallback">
                  <el-icon><Picture /></el-icon>
                  <span>暂无图片</span>
                </div>
              </div>

              <!-- 缩略图 -->
              <div v-if="images.length > 1" class="thumbs">
                <button
                  v-for="(img, index) in images"
                  :key="`${img}-${index}`"
                  class="thumb"
                  :class="{ active: activeIndex === index }"
                  @click="activeIndex = index"
                >
                  <el-image :src="img" fit="cover" lazy>
                    <template #error>
                      <div class="thumb-error">
                        <el-icon><Picture /></el-icon>
                      </div>
                    </template>
                  </el-image>
                </button>
              </div>
            </div>
          </el-col>

          <!-- 右栏：商品信息 -->
          <el-col :xs="24" :sm="24" :md="14" :lg="14">
            <div class="card info-card">
              <h1 class="product-title">{{ product.title }}</h1>

              <!-- 价格区 -->
              <div class="price-bar">
                <div class="price-main">
                  <span class="price">
                    <span class="symbol">¥</span>{{ formatPrice(product.price) }}
                  </span>
                  <span v-if="product.originalPrice" class="original-price">
                    ¥{{ formatPrice(product.originalPrice) }}
                  </span>
                </div>

                <el-tag :type="tagTypeOf(product.condition)" effect="dark">
                  {{ product.conditionDisplayName || conditionText(product.condition) }}
                </el-tag>
              </div>

              <!-- 属性 -->
              <el-descriptions :column="2" class="attr-list">
                <el-descriptions-item label="分类">
                  {{ product.categoryName || '未分类' }}
                </el-descriptions-item>
                <el-descriptions-item label="成色">
                  {{ product.conditionDisplayName || conditionText(product.condition) }}
                </el-descriptions-item>
                <el-descriptions-item label="发布时间">
                  {{ formatTime(product.createdAt) }}
                </el-descriptions-item>
              </el-descriptions>

              <el-divider />

              <!-- 卖家卡片 -->
              <div class="seller-card">
                <div class="seller-info">
                  <el-avatar :size="44" class="seller-avatar">
                    {{ avatarText }}
                  </el-avatar>

                  <div class="seller-text">
                    <div class="seller-name">
                      {{ product.sellerName || '未知卖家' }}
                      <span v-if="genderText" class="seller-gender">（{{ genderText }}）</span>
                    </div>
                    <div class="seller-school">{{ product.sellerSchool || '学校未填写' }}</div>
                  </div>
                </div>

                <el-button
                  v-if="!isOwner"
                  class="contact-small"
                  :icon="ChatDotRound"
                  @click="handleContact"
                >
                  联系卖家
                </el-button>
              </div>

              <!-- 底部操作：卖家本人只显示管理入口 -->
              <div class="actions">
                <el-button
                  v-if="isOwner"
                  class="action-btn"
                  type="primary"
                  @click="router.push({ path: '/mine', query: { edit: product.id } })"
                >
                  管理我的闲置
                </el-button>

                <template v-else>
                  <el-button class="action-btn" plain type="primary" @click="handleContact">
                    联系卖家
                  </el-button>
                  <el-button class="action-btn" type="primary" @click="handleWant">
                    我想要
                  </el-button>
                </template>
              </div>
            </div>
          </el-col>
        </el-row>

        <!-- 商品描述 -->
        <div class="card description-card">
          <h2 class="section-title">商品描述</h2>

          <div
            v-if="product.description"
            class="description-content"
            v-html="renderDescription(product.description)"
          ></div>
          <p v-else class="description-empty">卖家很懒，没有写描述</p>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowLeft, Picture, ChatDotRound } from '@element-plus/icons-vue'
import { getProductDetail } from '@/api/product'
import { fileBaseUrl } from '@/config'

const route = useRoute()
const router = useRouter()

// 先转义 HTML，保留换行，避免描述中的脚本被浏览器执行（存储型 XSS）
const escapeHtml = (text) =>
  String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const renderDescription = (text) => escapeHtml(text).replace(/\n/g, '<br>')

const product = ref(null)
const loading = ref(false)
// loading / ok / error / none / off
const pageState = ref('loading')

const activeIndex = ref(0)

const stateText = computed(() => {
  if (pageState.value === 'off') return '该商品已下架'
  if (pageState.value === 'error') return '商品加载失败，请稍后重试'
  return '商品不存在或已被删除'
})

// 当前登录用户（用于判断是否是卖家本人）
const currentUserId = computed(() => {
  try {
    return JSON.parse(localStorage.getItem('userInfo') || '{}').id
  } catch {
    return null
  }
})

const isOwner = computed(
  () => !!product.value && !!currentUserId.value && product.value.userId === currentUserId.value
)

// 卖家查看自己商品时的状态提示
const ownerStatusTip = computed(() => {
  if (!isOwner.value) return ''
  const status = Number(product.value?.status)
  if (status === 0) return '该商品正在审核中，审核通过后买家才能看到'
  if (status === 2) return '该商品已下架，买家无法看到'
  if (status === 3) return '该商品已被平台下架，请修改后重新提交审核'
  return ''
})

// ============ 图片 ============
// images 契约给的是数组，这里兼容逗号分隔字符串
const resolveImages = (raw) => {
  if (!raw) return []
  if (Array.isArray(raw)) return raw.filter(Boolean)
  return String(raw)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

const imageUrl = (path) => {
  if (!path) return ''
  if (/^https?:\/\//.test(path)) return path
  return `${fileBaseUrl}${path.startsWith('/') ? '' : '/'}${path}`
}

const images = computed(() => resolveImages(product.value?.images).map(imageUrl))

const mainImage = computed(() => images.value[activeIndex.value] || '')

// 切换商品时缩略图选中项复位
watch(images, () => {
  activeIndex.value = 0
})

// ============ 加载详情 ============
const loadDetail = async () => {
  loading.value = true
  pageState.value = 'loading'

  try {
    const data = await getProductDetail(route.params.id)
    // 拦截器已剥壳，data 就是商品对象
    if (!data || !data.id) {
      product.value = null
      pageState.value = 'none'
      return
    }

    product.value = data
    // 上架中的商品所有人可见；其他状态只有卖家本人能预览
    pageState.value = Number(data.status) === 1 || isOwner.value ? 'ok' : 'off'
  } catch (error) {
    product.value = null
    pageState.value = 'error'
    ElMessage.error('商品加载失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

loadDetail()

// ============ 展示格式化 ============
const formatPrice = (value) => Number(value || 0).toFixed(2)

const conditionText = (condition) => {
  const map = { 1: '全新', 2: '九成新', 3: '八成新', 4: '七成新以下' }
  return map[condition] || '未知成色'
}

const tagTypeOf = (condition) => {
  const map = { 1: 'success', 2: 'primary', 3: 'warning', 4: 'info' }
  return map[condition] || 'info'
}

// createdAt 是 ISO 字符串，展示到分钟
const formatTime = (value) => {
  if (!value) return '—'
  return String(value).replace('T', ' ').slice(0, 16)
}

const avatarText = computed(() => (product.value?.sellerName || '卖').slice(0, 1))

const genderText = computed(() => {
  const map = { 0: '', 1: '男', 2: '女' }
  return map[product.value?.sellerGender] || ''
})

// ============ 交互 ============
const goBack = () => router.back()
const goHome = () => router.push('/')

const isLogin = () => !!localStorage.getItem('token')

// 联系卖家：未登录先跳登录，已登录弹手机号
const handleContact = async () => {
  if (!isLogin()) {
    ElMessage.warning('请先登录')
    router.push('/auth/login')
    return
  }

  if (!product.value?.sellerPhone) {
    ElMessage.info('卖家未留下联系方式')
    return
  }

  try {
    await ElMessageBox.alert(product.value.sellerPhone, '联系卖家', {
      confirmButtonText: '知道了'
    })
  } catch {
    // 关闭弹窗
  }
}

// 我想要：契约没有下单接口
const handleWant = () => {
  if (!isLogin()) {
    ElMessage.warning('请先登录')
    router.push('/auth/login')
    return
  }

  ElMessage.info('下单功能开发中，请先联系卖家')
}
</script>

<style scoped lang="scss">
$primary: #4a90e2;
$price-color: #ff6b35;

.detail-page {
  padding: 20px;
  box-sizing: border-box;
  background: #f5f7fb;
  color: #303133;
  font-size: 14px;
  text-align: left;
}

.page-inner {
  max-width: 1200px;
  min-height: 420px;
  margin: 0 auto;
}

.card {
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(16, 42, 74, 0.06);
}

/* ============ 顶部 ============ */
.page-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.back-btn {
  font-size: 14px;
  transition: transform 0.2s ease;

  &:hover {
    transform: translateX(-2px);
  }
}

.crumb-current {
  display: inline-block;
  max-width: 320px;
  overflow: hidden;
  color: #909399;
  text-overflow: ellipsis;
  vertical-align: bottom;
  white-space: nowrap;
}

.state-card {
  padding: 60px 0;
}

.owner-status-bar {
  margin-bottom: 16px;
}

/* ============ 图片画廊 ============ */
.gallery-card {
  padding: 16px;
}

.main-image {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 420px;
  overflow: hidden;
  border-radius: 12px;
  background: #fff;
  border: 1px solid #f0f0f0;
}

.preview-img {
  width: 100%;
  height: 100%;

  :deep(.el-image__inner) {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
}

.image-fallback {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 100%;
  background: #f7f9fc;
  color: #c0c4cc;
  font-size: 32px;

  span {
    font-size: 13px;
  }
}

.thumbs {
  display: flex;
  gap: 10px;
  margin-top: 12px;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.thumb {
  flex-shrink: 0;
  width: 80px;
  height: 80px;
  padding: 0;
  overflow: hidden;
  border: 2px solid transparent;
  border-radius: 8px;
  background: #f7f9fc;
  cursor: pointer;
  transition: border-color 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 10px rgba(16, 42, 74, 0.1);
  }

  &.active {
    border-color: $primary;
  }

  :deep(.el-image) {
    display: block;
    width: 100%;
    height: 100%;
  }

  :deep(.el-image__inner) {
    width: 100%;
    height: 100%;
  }
}

.thumb-error {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  color: #c0c4cc;
}

/* ============ 右栏信息 ============ */
.info-card {
  padding: 24px;
}

.product-title {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  color: #1f2d3d;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.45;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.price-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 16px 0 20px;
  padding: 14px 18px;
  border-radius: 8px;
  background: #fff4ee;
}

.price-main {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.price {
  color: $price-color;
  font-size: 32px;
  font-weight: 700;
  line-height: 1;

  .symbol {
    margin-right: 2px;
    font-size: 20px;
  }
}

.original-price {
  color: #b0b3b8;
  font-size: 14px;
  text-decoration: line-through;
}

.attr-list {
  :deep(.el-descriptions__label) {
    color: #909399;
    font-weight: 400;
  }

  :deep(.el-descriptions__content) {
    color: #303133;
  }
}

:deep(.el-divider) {
  margin: 20px 0;
}

/* 卖家卡片 */
.seller-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 8px;
  background: #f7f9fc;
}

.seller-info {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.seller-avatar {
  flex-shrink: 0;
  background: $primary;
  color: #fff;
  font-size: 16px;
}

.seller-text {
  min-width: 0;
}

.seller-name {
  overflow: hidden;
  color: #1f2d3d;
  font-size: 14px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.seller-gender {
  color: #909399;
  font-size: 12px;
  font-weight: 400;
}

.seller-school {
  margin-top: 2px;
  overflow: hidden;
  color: #909399;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.contact-small {
  flex-shrink: 0;
  border-radius: 8px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 14px rgba(74, 144, 226, 0.2);
  }
}

/* 底部操作 */
.actions {
  display: flex;
  justify-content: space-between;
  gap: 10%;
  margin-top: 20px;
}

.action-btn {
  width: 45%;
  height: 48px;
  border-radius: 8px;
  font-size: 16px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 18px rgba(74, 144, 226, 0.24);
  }
}

/* ============ 描述 ============ */
.description-card {
  margin-top: 20px;
  padding: 24px;
}

.section-title {
  margin: 0 0 16px;
  padding-left: 10px;
  border-left: 3px solid $primary;
  color: #1f2d3d;
  font-size: 18px;
  font-weight: 600;
  line-height: 1.2;
}

.description-content {
  color: #4a4f57;
  font-size: 14px;
  line-height: 1.8;
  word-break: break-word;

  :deep(img) {
    max-width: 100%;
    border-radius: 8px;
  }
}

.description-empty {
  margin: 0;
  padding: 12px 0;
  color: #a8abb2;
  font-size: 14px;
}

/* ============ 响应式 ============ */
@media (max-width: 991px) {
  .main-image {
    height: 320px;
  }

  .info-card {
    margin-top: 20px;
  }
}

@media (max-width: 767px) {
  .detail-page {
    padding: 12px;
  }

  .crumb-current {
    max-width: 140px;
  }

  .main-image {
    height: 260px;
  }

  .product-title {
    font-size: 19px;
  }

  .price {
    font-size: 26px;
  }

  .actions {
    gap: 12px;
  }

  .action-btn {
    width: 50%;
  }
}
</style>
