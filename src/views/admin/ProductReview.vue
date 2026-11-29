<template>
  <div class="review-page">
    <!-- 搜索栏 -->
    <div class="search-card">
      <el-input
        v-model="query.keyword"
        class="search-input"
        placeholder="搜索商品标题"
        clearable
        :prefix-icon="Search"
        @keyup.enter="handleSearch"
        @clear="handleSearch"
      />

      <el-select
        v-model="query.categoryId"
        class="search-select"
        placeholder="全部分类"
        clearable
        @change="handleSearch"
      >
        <el-option
          v-for="cat in categories"
          :key="cat.id"
          :label="cat.name"
          :value="cat.id"
        />
      </el-select>

      <el-select
        v-model="query.status"
        class="search-select status-select"
        placeholder="全部状态"
        clearable
        @change="handleSearch"
      >
        <el-option label="上架中" :value="1" />
        <el-option label="待审核" :value="0" />
        <el-option label="已下架" :value="2" />
        <el-option label="平台下架" :value="3" />
      </el-select>

      <el-button type="primary" class="search-btn" @click="handleSearch">查询</el-button>
      <el-button class="reset-btn" @click="handleReset">重置</el-button>
    </div>

    <!-- 加载失败 -->
    <el-alert
      v-if="loadError"
      class="error-bar"
      type="error"
      :closable="false"
      show-icon
      title="商品加载失败，请稍后重试"
    >
      <el-button size="small" @click="loadData">重新加载</el-button>
    </el-alert>

    <!-- 表格 -->
    <div class="table-card">
      <div class="table-head">
        <h2>商品审核</h2>
        <span class="table-tip">共 {{ total }} 件商品</span>
      </div>

      <el-table
        v-loading="loading"
        :data="records"
        stripe
        row-key="id"
        class="review-table"
      >
        <!-- 商品 -->
        <el-table-column label="商品" min-width="280">
          <template #default="{ row }">
            <div class="product-cell">
              <el-image
                v-if="coverOf(row)"
                :src="coverOf(row)"
                :preview-src-list="imageListOf(row)"
                fit="cover"
                lazy
                class="product-cover"
                @click.stop
              >
                <template #error>
                  <div class="cover-fallback">
                    <el-icon><Picture /></el-icon>
                  </div>
                </template>
              </el-image>

              <div v-else class="product-cover cover-fallback">
                <el-icon><Picture /></el-icon>
              </div>

              <div class="product-title">{{ row.title }}</div>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="sellerName" label="发布者" width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ row.sellerName || '—' }}</template>
        </el-table-column>

        <el-table-column label="价格" width="110">
          <template #default="{ row }">
            <span class="price">¥{{ formatPrice(row.price) }}</span>
          </template>
        </el-table-column>

        <el-table-column prop="categoryName" label="分类" width="110">
          <template #default="{ row }">{{ row.categoryName || '未分类' }}</template>
        </el-table-column>

        <el-table-column prop="conditionDisplayName" label="成色" width="100">
          <template #default="{ row }">{{ row.conditionDisplayName || '—' }}</template>
        </el-table-column>

        <el-table-column label="发布时间" width="120">
          <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
        </el-table-column>

        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" size="small">
              {{ row.statusDisplayName || statusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="170" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row)">详情</el-button>
            <el-button
              v-if="row.status === 0"
              link
              type="success"
              @click="handleApprove(row)"
            >
              通过
            </el-button>
            <el-button
              v-if="row.status === 1"
              link
              type="danger"
              @click="handleOff(row)"
            >
              下架
            </el-button>
          </template>
        </el-table-column>

        <!-- 空状态 -->
        <template #empty>
          <el-empty description="没有符合条件的商品" />
        </template>
      </el-table>

      <!-- 分页 -->
      <div class="pager">
        <el-pagination
          v-model:current-page="pageNum"
          v-model:page-size="pageSize"
          background
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          :page-sizes="[10, 20, 30]"
          @current-change="loadData"
          @size-change="handleSizeChange"
        />
      </div>
    </div>

    <!-- 详情抽屉 -->
    <el-drawer
      v-model="drawerVisible"
      title="商品详情"
      size="480px"
      class="detail-drawer"
    >
      <div v-loading="detailLoading" class="drawer-body">
        <!-- 图片轮播 -->
        <el-carousel
          v-if="detailImages.length"
          height="260px"
          :autoplay="false"
          indicator-position="outside"
          class="drawer-carousel"
        >
          <el-carousel-item v-for="img in detailImages" :key="img">
            <el-image
              :src="img"
              :preview-src-list="detailImages"
              fit="contain"
              class="drawer-image"
            >
              <template #error>
                <div class="cover-fallback">
                  <el-icon><Picture /></el-icon>
                </div>
              </template>
            </el-image>
          </el-carousel-item>
        </el-carousel>

        <div v-else class="drawer-no-image">
          <el-icon><Picture /></el-icon>
          <span>暂无图片</span>
        </div>

        <!-- 字段信息 -->
        <el-descriptions :column="1" border class="drawer-desc">
          <el-descriptions-item label="商品标题">
            {{ detail?.title || '—' }}
          </el-descriptions-item>
          <el-descriptions-item label="发布者">
            {{ detail?.sellerName || '—' }}
          </el-descriptions-item>
          <el-descriptions-item label="价格">
            <span class="price">¥{{ formatPrice(detail?.price) }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="原价">
            {{ detail?.originalPrice ? `¥${formatPrice(detail.originalPrice)}` : '—' }}
          </el-descriptions-item>
          <el-descriptions-item label="分类">
            {{ detail?.categoryName || '未分类' }}
          </el-descriptions-item>
          <el-descriptions-item label="成色">
            {{ detail?.conditionDisplayName || '—' }}
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="statusTagType(detail?.status)" size="small">
              {{ detail?.statusDisplayName || statusText(detail?.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="发布时间">
            {{ formatDate(detail?.createdAt) }}
          </el-descriptions-item>
          <el-descriptions-item label="商品描述">
            <div v-if="detail?.description" class="drawer-description">
              {{ detail.description }}
            </div>
            <span v-else>卖家没有填写描述</span>
          </el-descriptions-item>
        </el-descriptions>
      </div>

      <template #footer>
        <div class="drawer-footer">
          <el-button @click="drawerVisible = false">关闭</el-button>
          <el-button
            v-if="detail?.status === 1"
            type="danger"
            :loading="offLoading"
            @click="handleOff(detail)"
          >
            下架该商品
          </el-button>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Picture } from '@element-plus/icons-vue'
import { getAdminProductList, getProductDetail, adminOffProduct, approveProduct } from '@/api/product'
import { getCategoryList } from '@/api/category'
import { fileBaseUrl } from '@/config'

// ============ 搜索条件 ============
const query = reactive({
  keyword: '',
  categoryId: null,
  status: null
})

// ============ 列表 ============
const records = ref([])
const loading = ref(false)
const loadError = ref(false)
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)

const loadData = async () => {
  loading.value = true
  loadError.value = false

  try {
    const params = {
      pageNum: pageNum.value,
      pageSize: pageSize.value
    }

    if (query.keyword.trim()) params.keyword = query.keyword.trim()
    if (query.categoryId) params.categoryId = query.categoryId
    // 状态筛选参数契约未列出，后端不支持时会被忽略
    if (query.status !== null && query.status !== '') params.status = query.status

    const data = await getAdminProductList(params)

    if (Array.isArray(data)) {
      records.value = data
      total.value = data.length
    } else {
      records.value = data?.records || []
      total.value = Number(data?.total || 0)
    }
  } catch (error) {
    records.value = []
    total.value = 0
    loadError.value = true
    ElMessage.error(error?.message || '商品加载失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

// ============ 分类 ============
const categories = ref([])

const loadCategories = async () => {
  try {
    const data = await getCategoryList()
    categories.value = Array.isArray(data) ? data : []
  } catch (error) {
    ElMessage.error(error?.message || '分类加载失败，请稍后重试')
  }
}

// ============ 查询操作 ============
const handleSearch = () => {
  pageNum.value = 1
  loadData()
}

const handleReset = () => {
  query.keyword = ''
  query.categoryId = null
  query.status = null
  pageNum.value = 1
  loadData()
}

const handleSizeChange = () => {
  pageNum.value = 1
  loadData()
}

// ============ 展示格式化 ============
const imageArray = (raw) => {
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

const imageListOf = (row) => imageArray(row.images).map(imageUrl)
const coverOf = (row) => imageListOf(row)[0] || ''

const formatPrice = (value) => Number(value || 0).toFixed(2)

const formatDate = (value) => {
  if (!value) return '—'
  return String(value).replace('T', ' ').slice(0, 10)
}

const statusText = (status) => {
  const map = { 1: '上架中', 0: '待审核', 2: '已下架', 3: '平台下架' }
  return map[status] || '未知状态'
}

const statusTagType = (status) => {
  const map = { 1: 'success', 0: 'warning', 2: 'info', 3: 'danger' }
  return map[status] || 'info'
}

// ============ 审核通过 ============
const handleApprove = async (row) => {
  if (!row?.id) return

  try {
    await ElMessageBox.confirm(`确定通过「${row.title}」的审核并上架吗？`, '审核确认', {
      type: 'warning',
      confirmButtonText: '通过并上架',
      cancelButtonText: '取消'
    })
  } catch {
    return
  }

  try {
    await approveProduct(row.id)
    ElMessage.success('审核通过，商品已上架')
    loadData()
  } catch {
    // 错误提示由请求拦截器统一处理
  }
}

// ============ 详情抽屉 ============
const drawerVisible = ref(false)
const detailLoading = ref(false)
const detail = ref(null)

const detailImages = ref([])

const openDetail = async (row) => {
  drawerVisible.value = true
  detail.value = row
  detailImages.value = imageListOf(row)
  detailLoading.value = true

  try {
    const data = await getProductDetail(row.id)
    if (data?.id) {
      detail.value = data
      detailImages.value = imageListOf(data)
    }
  } catch (error) {
    // 详情接口失败时保留行数据，不阻塞查看
    ElMessage.warning('详情加载不完整，已展示列表信息')
  } finally {
    detailLoading.value = false
  }
}

// ============ 下架 ============
const offLoading = ref(false)

const handleOff = async (row) => {
  if (!row?.id) return

  try {
    await ElMessageBox.confirm('确定下架该商品？下架后买家不可见', '违规处理', {
      type: 'warning',
      confirmButtonText: '确定下架',
      cancelButtonText: '取消'
    })
  } catch {
    return
  }

  offLoading.value = true
  try {
    await adminOffProduct(row.id)
    ElMessage.success('已下架该商品')
    drawerVisible.value = false
    loadData()
  } catch (error) {
    ElMessage.error(error?.message || '下架失败，请稍后重试')
  } finally {
    offLoading.value = false
  }
}

// ============ 初始化 ============
onMounted(() => {
  loadCategories()
  loadData()
})
</script>

<style scoped lang="scss">
$primary: #4a90e2;
$price-color: #ff6b35;

.review-page {
  padding: 4px;
  color: #303133;
  font-size: 14px;
  text-align: left;
}

/* ============ 搜索栏 ============ */
.search-card {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 18px 20px;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 2px 10px rgba(16, 42, 74, 0.05);
}

.search-input {
  width: 240px;
}

.search-select {
  width: 160px;
}

.status-select {
  width: 140px;
}

.search-btn,
.reset-btn {
  height: 36px;
  border-radius: 8px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-1px);
  }
}

.search-btn:hover {
  box-shadow: 0 6px 14px rgba(74, 144, 226, 0.28);
}

.error-bar {
  margin-top: 16px;
  border-radius: 8px;
}

/* ============ 表格卡片 ============ */
.table-card {
  margin-top: 16px;
  padding: 20px;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 2px 10px rgba(16, 42, 74, 0.05);
}

.table-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 14px;

  h2 {
    margin: 0;
    color: #1f2d3d;
    font-size: 17px;
    font-weight: 600;
  }
}

.table-tip {
  color: #a8abb2;
  font-size: 12px;
}

/* 表格 hover 高亮 */
.review-table {
  width: 100%;

  :deep(.el-table__body tr:hover > td.el-table__cell) {
    background: #f3f8ff;
  }

  :deep(.el-table__row) {
    transition: background-color 0.2s ease;
  }
}

.product-cell {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.product-cover {
  flex-shrink: 0;
  width: 60px;
  height: 60px;
  overflow: hidden;
  border-radius: 8px;
  background: #f7f9fc;

  :deep(.el-image__inner) {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.cover-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border-radius: 8px;
  background: #f2f4f7;
  color: #c0c4cc;
  font-size: 22px;
}

.product-title {
  display: -webkit-box;
  overflow: hidden;
  color: #1f2d3d;
  font-size: 14px;
  line-height: 1.45;
  word-break: break-all;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.price {
  color: $price-color;
  font-weight: 600;
}

/* ============ 分页 ============ */
.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 18px;
  overflow-x: auto;
}

/* ============ 抽屉 ============ */
.drawer-body {
  min-height: 240px;
}

.drawer-carousel {
  border-radius: 10px;
  overflow: hidden;
  background: #f7f9fc;
}

.drawer-image {
  width: 100%;
  height: 100%;

  :deep(.el-image__inner) {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
}

.drawer-no-image {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 180px;
  border-radius: 10px;
  background: #f7f9fc;
  color: #c0c4cc;

  span {
    font-size: 13px;
  }
}

.drawer-desc {
  margin-top: 18px;

  :deep(.el-descriptions__label) {
    width: 92px;
    color: #909399;
    font-weight: 400;
  }
}

.drawer-description {
  max-height: 180px;
  overflow-y: auto;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
}

.drawer-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

/* ============ 响应式 ============ */
@media (max-width: 767px) {
  .search-card {
    padding: 14px;
  }

  .search-input,
  .search-select,
  .status-select {
    width: 100%;
  }

  .search-btn,
  .reset-btn {
    flex: 1;
  }

  .table-card {
    padding: 14px;
    overflow-x: auto;
  }

  .pager {
    justify-content: center;
  }
}
</style>
