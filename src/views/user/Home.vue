<template>
  <div class="home-page">
    <!-- 1. 搜索区 -->
    <section class="hero">
      <h1 class="hero-title">发现身边的好物</h1>
      <p class="hero-subtitle">校园闲置，当面交易，省心又省钱</p>

      <div class="search-box">
        <el-input
          v-model="searchInput"
          class="search-input"
          placeholder="搜商品、搜教材、搜数码…"
          clearable
          @keyup.enter="handleSearch"
        />
        <el-button type="primary" class="search-btn" :icon="Search" @click="handleSearch">
          搜索
        </el-button>
      </div>

      <div class="hot-keywords">
        <span class="hot-label">热门：</span>
        <button
          v-for="kw in hotKeywords"
          :key="kw"
          class="hot-tag"
          @click="handleHotKeyword(kw)"
        >
          {{ kw }}
        </button>
      </div>
    </section>

    <div class="page-content">
      <!-- 2. 分类导航 -->
      <div class="category-card">
        <div class="category-scroll">
          <button
            class="category-pill"
            :class="{ active: activeCategoryId === null }"
            @click="selectCategory(null)"
          >
            <el-icon class="pill-icon"><Grid /></el-icon>
            <span>全部</span>
          </button>

          <button
            v-for="cat in categories"
            :key="cat.id"
            class="category-pill"
            :class="{ active: activeCategoryId === cat.id }"
            @click="selectCategory(cat.id)"
          >
            <span class="pill-icon">{{ cat.icon || '📦' }}</span>
            <span>{{ cat.name }}</span>
          </button>
        </div>
      </div>

      <!-- 3. 排序工具条 -->
      <div class="sort-bar">
        <span class="total-text">共 {{ total }} 件商品</span>

        <div class="sort-actions">
          <button
            v-for="opt in sortOptions"
            :key="opt.value"
            class="sort-btn"
            :class="{ active: sortType === opt.value }"
            @click="handleSort(opt.value)"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>

      <!-- 4. 商品网格 -->
      <div
        ref="gridRef"
        v-loading="loading && products.length > 0"
        element-loading-text="加载中..."
        class="product-area"
      >
        <!-- 首次加载骨架屏 -->
        <div v-if="loading && !products.length" class="skeleton-grid">
          <div v-for="n in 8" :key="n" class="skeleton-card">
            <el-skeleton animated>
              <template #template>
                <el-skeleton-item variant="image" class="skeleton-cover" />
                <div class="skeleton-body">
                  <el-skeleton-item variant="h3" style="width: 80%" />
                  <el-skeleton-item variant="text" style="width: 50%" />
                  <el-skeleton-item variant="text" style="width: 60%" />
                </div>
              </template>
            </el-skeleton>
          </div>
        </div>

        <template v-else>
          <el-row v-if="sortedProducts.length" :key="gridKey" :gutter="20" class="product-row">
            <el-col
              v-for="item in sortedProducts"
              :key="item.id"
              :xs="24"
              :sm="12"
              :md="8"
              :lg="6"
              class="product-col"
            >
              <div class="product-card" @click="goDetail(item.id)">
                <!-- 封面 -->
                <div class="cover">
                  <el-image
                    v-if="coverOf(item)"
                    :src="coverOf(item)"
                    :preview-src-list="previewListOf(item)"
                    fit="cover"
                    lazy
                    hide-on-click-modal
                    @click.stop
                  >
                    <template #error>
                      <div class="image-fallback">
                        <el-icon><Picture /></el-icon>
                      </div>
                    </template>
                  </el-image>

                  <div v-else class="image-fallback">
                    <el-icon><Picture /></el-icon>
                  </div>

                  <!-- 成色标签 -->
                  <el-tag
                    class="condition-tag"
                    :type="tagTypeOf(item.condition)"
                    effect="dark"
                    size="small"
                  >
                    {{ item.conditionDisplayName || conditionText(item.condition) }}
                  </el-tag>
                </div>

                <!-- 内容 -->
                <div class="card-body">
                  <h3 class="product-title">{{ item.title }}</h3>

                  <div class="price-row">
                    <span class="price">
                      <span class="symbol">¥</span>{{ formatPrice(item.price) }}
                    </span>
                    <span v-if="item.originalPrice" class="original-price">
                      ¥{{ formatPrice(item.originalPrice) }}
                    </span>
                  </div>

                  <div class="meta-row">
                    <span class="seller">
                      <el-icon><User /></el-icon>{{ item.sellerName || '未知卖家' }}
                    </span>
                    <span class="school">{{ item.sellerSchool || '学校未填写' }}</span>
                  </div>
                </div>
              </div>
            </el-col>
          </el-row>

          <!-- 空状态 -->
          <el-empty v-else description="没有找到相关商品">
            <el-button type="primary" @click="clearFilters">清空筛选条件</el-button>
          </el-empty>
        </template>
      </div>

      <!-- 5. 分页 -->
      <div v-if="total > 0" class="pager">
        <el-pagination
          v-model:current-page="pageNum"
          :page-size="pageSize"
          :total="total"
          layout="total, prev, pager, next"
          background
          @current-change="handlePageChange"
        />
      </div>
    </div>

    <!-- 6. 悬浮发布按钮 -->
    <el-tooltip content="发布商品" placement="left">
      <button class="publish-fab" @click="goPublish">
        <el-icon><Plus /></el-icon>
      </button>
    </el-tooltip>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Search, Grid, User, Picture, Plus } from '@element-plus/icons-vue'
import { getCategoryList } from '@/api/category'
import { getProductList } from '@/api/product'
import { fileBaseUrl } from '@/config'

const router = useRouter()

// ============ 分类 ============
const categories = ref([])

// ============ 商品列表 ============
const products = ref([])
const total = ref(0)
const loading = ref(false)

// ============ 查询条件 ============
const searchInput = ref('')
const keyword = ref('')
const activeCategoryId = ref(null)
const pageNum = ref(1)
const pageSize = 12

// 排序：契约没给排序参数，这里只对当前页数据做前端排序
const sortType = ref('latest')
const sortOptions = [
  { label: '最新发布', value: 'latest' },
  { label: '价格从低到高', value: 'priceAsc' },
  { label: '价格从高到低', value: 'priceDesc' }
]

// 热门搜索词
const hotKeywords = ['高数教材', '自行车', '键盘', '台灯']

const gridRef = ref(null)

// 排序 / 筛选变化时更换 key，让卡片重新播放入场动画
const gridKey = computed(
  () => `${sortType.value}-${pageNum.value}-${activeCategoryId.value ?? 'all'}-${keyword.value}`
)

const sortedProducts = computed(() => {
  const list = [...products.value]
  if (sortType.value === 'priceAsc') {
    return list.sort((a, b) => Number(a.price) - Number(b.price))
  }
  if (sortType.value === 'priceDesc') {
    return list.sort((a, b) => Number(b.price) - Number(a.price))
  }
  return list
})

// 加载分类
const loadCategories = async () => {
  try {
    const data = await getCategoryList()
    // 拦截器已剥壳，data 就是分类数组
    categories.value = Array.isArray(data) ? data : []
  } catch (error) {
    ElMessage.error('分类加载失败，请稍后重试')
  }
}

// 加载商品
const loadProducts = async () => {
  loading.value = true
  try {
    const params = {
      pageNum: pageNum.value,
      pageSize
    }
    if (activeCategoryId.value !== null) {
      params.categoryId = activeCategoryId.value
    }
    if (keyword.value) {
      params.keyword = keyword.value
    }

    const data = await getProductList(params)
    products.value = Array.isArray(data?.records)
      ? data.records
      : Array.isArray(data)
        ? data
        : []
    total.value = Number(data?.total ?? products.value.length) || 0
  } catch (error) {
    ElMessage.error('商品加载失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  // 分类和商品同时请求
  Promise.all([loadCategories(), loadProducts()])
})

// 搜索
const handleSearch = () => {
  keyword.value = searchInput.value.trim()
  pageNum.value = 1
  loadProducts()
  scrollToGrid()
}

// 点击热门词直接搜索
const handleHotKeyword = (kw) => {
  searchInput.value = kw
  keyword.value = kw
  activeCategoryId.value = null
  pageNum.value = 1
  loadProducts()
  scrollToGrid()
}

// 切换分类
const selectCategory = (id) => {
  if (activeCategoryId.value === id) return
  activeCategoryId.value = id
  pageNum.value = 1
  loadProducts()
}

// 切换排序（纯前端排序，不重复请求）
const handleSort = (type) => {
  if (sortType.value === type) return
  sortType.value = type
}

// 翻页
const handlePageChange = () => {
  loadProducts()
  scrollToGrid()
}

// 清空所有筛选条件
const clearFilters = () => {
  searchInput.value = ''
  keyword.value = ''
  activeCategoryId.value = null
  pageNum.value = 1
  loadProducts()
}

const scrollToGrid = () => {
  gridRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const goDetail = (id) => {
  router.push(`/product/${id}`)
}

// 未登录点发布先跳登录
const goPublish = () => {
  if (!localStorage.getItem('token')) {
    ElMessage.warning('请先登录')
    router.push('/auth/login')
    return
  }
  router.push('/publish')
}

// ============ 图片处理 ============
// images 是相对路径字符串，可能有多张（逗号分隔），这里做兼容处理
const resolveImages = (images) => {
  if (!images) return []
  if (Array.isArray(images)) return images.filter(Boolean)
  return String(images)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

// 拼成完整地址，已经是 http 开头的不再拼接
const imageUrl = (path) => {
  if (!path) return ''
  if (/^https?:\/\//.test(path)) return path
  return `${fileBaseUrl}${path.startsWith('/') ? '' : '/'}${path}`
}

const coverOf = (item) => {
  const list = resolveImages(item.images)
  return list.length ? imageUrl(list[0]) : ''
}

const previewListOf = (item) => resolveImages(item.images).map(imageUrl)

// ============ 展示格式化 ============
const formatPrice = (value) => Number(value || 0).toFixed(2)

// condition：1全新 2九成新 3八成新 4七成新以下
const conditionText = (condition) => {
  const map = { 1: '全新', 2: '九成新', 3: '八成新', 4: '七成新以下' }
  return map[condition] || '未知成色'
}

const tagTypeOf = (condition) => {
  const map = { 1: 'success', 2: 'primary', 3: 'warning', 4: 'info' }
  return map[condition] || 'info'
}
</script>

<style scoped lang="scss">
$primary: #4a90e2;
$price-color: #ff6b35;

.home-page {
  padding-bottom: 60px;
  background: #f5f7fb;
  font-size: 14px;
  color: #303133;
  text-align: left;
}

/* ============ 1. 搜索区 ============ */
.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 220px;
  padding: 28px 20px;
  box-sizing: border-box;
  background: linear-gradient(135deg, #e8f2ff 0%, #f5f9ff 100%);
}

.hero-title {
  margin: 0 0 10px;
  font-size: 32px;
  font-weight: 700;
  letter-spacing: 1px;
  color: #123f6d;
}

.hero-subtitle {
  margin: 0 0 24px;
  font-size: 15px;
  color: #5b7a9d;
}

.search-box {
  position: relative;
  width: 600px;
  max-width: 100%;
}

.search-input {
  :deep(.el-input__wrapper) {
    height: 52px;
    padding: 0 118px 0 22px;
    border-radius: 26px;
    background: #fff;
    box-shadow: 0 6px 20px rgba(16, 42, 74, 0.08);
    transition: box-shadow 0.25s ease;
  }

  :deep(.el-input__wrapper:hover) {
    box-shadow: 0 0 0 1px $primary inset, 0 6px 20px rgba(16, 42, 74, 0.1);
  }

  :deep(.el-input__wrapper.is-focus) {
    box-shadow: 0 0 0 1px $primary inset, 0 0 0 3px rgba(74, 144, 226, 0.12);
  }

  :deep(.el-input__inner) {
    font-size: 15px;
  }
}

.search-btn {
  position: absolute;
  top: 6px;
  right: 6px;
  height: 40px;
  padding: 0 24px;
  border-radius: 20px;
  font-size: 14px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 6px 14px rgba(74, 144, 226, 0.35);
  }
}

.hot-keywords {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 14px;
  font-size: 13px;
}

.hot-label {
  color: #7a8ea6;
}

.hot-tag {
  padding: 4px 12px;
  border: none;
  border-radius: 12px;
  background: rgba(74, 144, 226, 0.1);
  color: #357abd;
  font-size: 12px;
  cursor: pointer;
  transition: background-color 0.2s ease, color 0.2s ease, transform 0.2s ease;

  &:hover {
    background: $primary;
    color: #fff;
    transform: translateY(-1px);
  }
}

/* ============ 主体 ============ */
.page-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px 20px 0;
}

/* 2. 分类导航 */
.category-card {
  padding: 14px 16px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(16, 42, 74, 0.05);
}

.category-scroll {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.category-pill {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 6px;
  height: 38px;
  padding: 0 18px;
  border: none;
  border-radius: 19px;
  background: #f2f4f8;
  color: #606266;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.25s ease, color 0.25s ease, transform 0.25s ease,
    box-shadow 0.25s ease;

  &:hover {
    background: #e6eefb;
    color: #357abd;
    transform: translateY(-1px);
  }

  &.active {
    background: $primary;
    color: #fff;
    box-shadow: 0 4px 12px rgba(74, 144, 226, 0.35);
  }
}

.pill-icon {
  display: inline-flex;
  align-items: center;
  font-size: 16px;
}

/* 3. 排序条 */
.sort-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 22px 4px 16px;
}

.total-text {
  font-size: 13px;
  color: #909399;
}

.sort-actions {
  display: flex;
  gap: 20px;
}

.sort-btn {
  position: relative;
  padding: 0 0 4px;
  border: none;
  background: transparent;
  color: #606266;
  font-size: 14px;
  cursor: pointer;
  transition: color 0.2s ease;

  &:hover {
    color: $primary;
  }

  &.active {
    color: $primary;
    font-weight: 600;

    &::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 50%;
      width: 18px;
      height: 2px;
      border-radius: 1px;
      background: $primary;
      transform: translateX(-50%);
    }
  }
}

/* 4. 商品网格 */
.product-area {
  min-height: 200px;
}

.product-row {
  margin-bottom: -20px;
}

.product-col {
  margin-bottom: 20px;
  animation: cardIn 0.35s ease both;
}

@keyframes cardIn {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.product-card {
  overflow: hidden;
  background: #fff;
  border: 1px solid #f0f0f0;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  cursor: pointer;
  transition: transform 0.3s ease, box-shadow 0.3s ease;

  &:hover {
    transform: translateY(-6px);
    box-shadow: 0 14px 30px rgba(16, 42, 74, 0.14);

    :deep(.el-image__inner) {
      transform: scale(1.05);
    }
  }
}

.cover {
  position: relative;
  height: 180px;
  overflow: hidden;
  background: #f5f7fa;

  :deep(.el-image) {
    display: block;
    width: 100%;
    height: 100%;
  }

  :deep(.el-image__inner) {
    width: 100%;
    height: 100%;
    transition: transform 0.3s ease;
  }
}

.image-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: #f2f4f8;
  color: #c0c4cc;
  font-size: 30px;
}

.condition-tag {
  position: absolute;
  top: 10px;
  right: 10px;
  border: none;
}

.card-body {
  padding: 12px;
}

.product-title {
  display: -webkit-box;
  height: calc(1.45em * 2);
  margin: 0 0 8px;
  overflow: hidden;
  color: #1f2d3d;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.45;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.price-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 10px;
}

.price {
  color: $price-color;
  font-size: 22px;
  font-weight: 700;
  line-height: 1;

  .symbol {
    margin-right: 1px;
    font-size: 14px;
  }
}

.original-price {
  color: #b0b3b8;
  font-size: 12px;
  text-decoration: line-through;
}

.meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: #909399;
}

.seller {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.school {
  flex-shrink: 0;
  max-width: 50%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #a8abb2;
}

/* 骨架屏 */
.skeleton-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
}

.skeleton-card {
  overflow: hidden;
  border: 1px solid #f0f0f0;
  border-radius: 12px;
  background: #fff;
}

.skeleton-cover {
  width: 100%;
  height: 180px;
}

.skeleton-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
}

/* 5. 分页 */
.pager {
  display: flex;
  justify-content: center;
  margin-top: 26px;
}

/* 6. 悬浮发布 */
.publish-fab {
  position: fixed;
  right: 36px;
  bottom: 40px;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border: none;
  border-radius: 50%;
  background: $primary;
  color: #fff;
  font-size: 24px;
  cursor: pointer;
  box-shadow: 0 8px 20px rgba(74, 144, 226, 0.45);
  transition: transform 0.25s ease, box-shadow 0.25s ease;

  &:hover {
    transform: translateY(-3px) scale(1.05);
    box-shadow: 0 12px 26px rgba(74, 144, 226, 0.55);
  }
}

/* ============ 响应式 ============ */
@media (max-width: 1199px) {
  .skeleton-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 991px) {
  .skeleton-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 767px) {
  .hero {
    min-height: 200px;
  }

  .hero-title {
    font-size: 24px;
  }

  .hero-subtitle {
    font-size: 13px;
  }

  .hot-keywords {
    flex-wrap: wrap;
  }

  .skeleton-grid {
    grid-template-columns: 1fr;
  }

  .sort-bar {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }

  .publish-fab {
    right: 20px;
    bottom: 24px;
    width: 50px;
    height: 50px;
  }
}
</style>
