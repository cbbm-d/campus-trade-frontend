<template>
  <div class="mine-page">
    <div class="page-inner">
      <!-- 页头 -->
      <header class="page-head">
        <div class="head-text">
          <h1>我的闲置</h1>
          <p>管理你发布的全部商品</p>
        </div>

        <el-button
          type="primary"
          class="publish-entry"
          :icon="Plus"
          @click="router.push('/publish')"
        >
          发布新商品
        </el-button>
      </header>

      <!-- 状态 Tab -->
      <div class="tabs-card">
        <el-tabs v-model="activeTab" class="status-tabs" @tab-change="handleTabChange">
          <el-tab-pane v-for="tab in tabs" :key="tab.name" :name="tab.name">
            <template #label>
              <span class="tab-label">{{ tab.label }}</span>
              <span class="tab-count">{{ counts[tab.name] }}</span>
            </template>
          </el-tab-pane>
        </el-tabs>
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
        <el-button size="small" @click="reload">重新加载</el-button>
      </el-alert>

      <!-- 商品网格 -->
      <div v-loading="loading" class="content-wrap">
        <div v-if="products.length" class="product-grid">
          <div
            v-for="item in products"
            :key="item.id"
            class="product-card"
            @click="goDetail(item.id)"
          >
            <!-- 封面 -->
            <div class="cover">
              <el-image
                v-if="coverOf(item)"
                :src="coverOf(item)"
                :preview-src-list="imageListOf(item)"
                fit="cover"
                lazy
                class="cover-img"
                @click.stop
              >
                <template #error>
                  <div class="cover-fallback">
                    <el-icon><Picture /></el-icon>
                  </div>
                </template>
              </el-image>

              <div v-else class="cover-fallback">
                <el-icon><Picture /></el-icon>
              </div>

              <el-tag
                class="status-tag"
                :type="statusTagType(item.status)"
                effect="dark"
                size="small"
              >
                {{ item.statusDisplayName || statusText(item.status) }}
              </el-tag>
            </div>

            <!-- 内容 -->
            <div class="card-body">
              <h3 class="card-title">{{ item.title }}</h3>

              <div class="card-price">
                <span class="symbol">¥</span>{{ formatPrice(item.price) }}
              </div>

              <div class="card-meta">
                <span>{{ item.categoryName || '未分类' }}</span>
                <span>{{ formatDate(item.createdAt) }}</span>
              </div>
            </div>

            <!-- 操作条（hover 滑出） -->
            <div class="card-actions" @click.stop>
              <el-button size="small" @click="openEdit(item)">编辑</el-button>

              <el-button
                v-if="item.status === 1"
                size="small"
                type="warning"
                plain
                @click="handleOff(item)"
              >
                下架
              </el-button>
              <el-button
                v-else-if="item.status === 2"
                size="small"
                type="success"
                plain
                @click="handleRelist(item)"
              >
                重新上架
              </el-button>
              <el-button
                v-else-if="item.status === 3"
                size="small"
                type="danger"
                plain
                @click="handleResubmit(item)"
              >
                重新提交审核
              </el-button>
            </div>
          </div>
        </div>

        <!-- 空状态 -->
        <el-empty v-else-if="!loading" :description="emptyText">
          <el-button type="primary" @click="router.push('/publish')">去发布</el-button>
        </el-empty>
      </div>

      <!-- 分页 -->
      <div v-if="total > pageSize" class="pager">
        <el-pagination
          background
          layout="total, prev, pager, next"
          :total="total"
          :page-size="pageSize"
          :current-page="pageNum"
          @current-change="handlePageChange"
        />
      </div>
    </div>

    <!-- 编辑弹窗 -->
    <el-dialog
      v-model="editVisible"
      title="编辑商品"
      width="520px"
      :close-on-click-modal="false"
    >
      <div v-loading="editLoading" class="edit-wrap">
        <el-form ref="editFormRef" :model="editForm" :rules="editRules" label-position="top">
          <el-form-item label="商品标题" prop="title">
            <el-input v-model="editForm.title" maxlength="60" show-word-limit />
          </el-form-item>

          <el-form-item label="售价" prop="price">
            <el-input-number
              v-model="editForm.price"
              class="full-width"
              :min="0.01"
              :max="999999"
              :precision="2"
              :step="1"
              controls-position="right"
            />
          </el-form-item>

          <el-form-item label="商品描述" prop="description">
            <el-input
              v-model="editForm.description"
              type="textarea"
              :rows="5"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>
        </el-form>
      </div>

      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="editSaving" @click="handleSaveEdit">
          保存
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Picture } from '@element-plus/icons-vue'
import {
  getMyProducts,
  getProductDetail,
  updateProduct,
  offShelfProduct
} from '@/api/product'
import { fileBaseUrl } from '@/config'

const router = useRouter()
const route = useRoute()

// ============ 列表 ============
const tabs = [
  { name: 'all', label: '全部' },
  { name: '1', label: '上架中' },
  { name: '0', label: '待审核' },
  { name: '2', label: '已下架' },
  { name: '3', label: '平台下架' }
]

const activeTab = ref('all')
const products = ref([])
const loading = ref(false)
const loadError = ref(false)

const pageNum = ref(1)
const pageSize = 12
const total = ref(0)

// 各 tab 数量角标
const counts = reactive({ all: 0, 0: 0, 1: 0, 2: 0, 3: 0 })

const emptyText = computed(() => {
  if (activeTab.value === '1') return '没有上架中的商品'
  if (activeTab.value === '0') return '没有待审核的商品'
  if (activeTab.value === '2') return '没有已下架的商品'
  if (activeTab.value === '3') return '没有被平台下架的商品'
  return '还没有发布商品，把你的闲置挂上来吧'
})

// 加载当前 tab 列表
const loadProducts = async () => {
  loading.value = true
  loadError.value = false

  try {
    const params = { pageNum: pageNum.value, pageSize }
    // tab 不是「全部」时按状态筛选
    if (activeTab.value !== 'all') {
      params.status = Number(activeTab.value)
    }

    const data = await getMyProducts(params)

    if (Array.isArray(data)) {
      products.value = data
      total.value = data.length
    } else {
      products.value = data?.records || []
      total.value = Number(data?.total || 0)
    }

    // 「全部」的总数直接作为 all 角标
    if (activeTab.value === 'all') {
      counts.all = total.value
    }
  } catch {
    products.value = []
    total.value = 0
    loadError.value = true
    ElMessage.error('商品加载失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

// 各状态数量：各请求一条，取 total
const loadCounts = async () => {
  const statuses = [1, 0, 2, 3]
  const results = await Promise.allSettled(
    statuses.map((status) => getMyProducts({ pageNum: 1, pageSize: 1, status }))
  )

  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      counts[statuses[index]] = Number(result.value?.total || 0)
    }
  })
}

const reload = () => {
  loadProducts()
  loadCounts()
}

const handleTabChange = () => {
  pageNum.value = 1
  loadProducts()
}

const handlePageChange = (page) => {
  pageNum.value = page
  loadProducts()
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

const imageListOf = (item) => imageArray(item.images).map(imageUrl)
const coverOf = (item) => imageListOf(item)[0] || ''

const formatPrice = (value) => Number(value || 0).toFixed(2)

// 时间显示到日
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

const goDetail = (id) => router.push(`/product/${id}`)

// ============ 下架 / 重新上架 ============
const handleOff = async (item) => {
  try {
    await ElMessageBox.confirm('下架后买家将看不到该商品，确定下架？', '下架确认', {
      type: 'warning',
      confirmButtonText: '确定下架',
      cancelButtonText: '取消'
    })
  } catch {
    return
  }

  try {
    await offShelfProduct(item.id)
    ElMessage.success('已下架')
    reload()
  } catch (error) {
    ElMessage.error(error?.message || '下架失败，请稍后重试')
  }
}

const handleRelist = async (item) => {
  try {
    await ElMessageBox.confirm('重新上架后买家将可以看到该商品，确定上架？', '上架确认', {
      type: 'warning',
      confirmButtonText: '确定上架',
      cancelButtonText: '取消'
    })
  } catch {
    return
  }

  try {
    // 契约约定更新接口改 status 实现重新上架
    await updateProduct(item.id, { status: 1 })
    ElMessage.success('已重新上架')
    reload()
  } catch (error) {
    ElMessage.error(error?.message || '上架失败，请稍后重试')
  }
}

// 平台下架的商品需重新提交审核，不能直接上架
const handleResubmit = async (item) => {
  try {
    await ElMessageBox.confirm(
      '该商品已被平台下架，重新提交后需管理员审核通过才会展示，确定提交？',
      '重新提交审核',
      {
        type: 'warning',
        confirmButtonText: '确定提交',
        cancelButtonText: '取消'
      }
    )
  } catch {
    return
  }

  try {
    await updateProduct(item.id, { status: 0 })
    ElMessage.success('已提交审核，请等待管理员审核')
    reload()
  } catch (error) {
    ElMessage.error(error?.message || '提交失败，请稍后重试')
  }
}

// ============ 编辑 ============
const editVisible = ref(false)
const editLoading = ref(false)
const editSaving = ref(false)
const editFormRef = ref(null)
const editDetail = ref(null)
const editForm = reactive({ title: '', price: null, description: '' })

const validatePrice = (rule, value, callback) => {
  if (value === null || value === undefined || value === '') {
    callback(new Error('请输入售价'))
    return
  }
  if (Number(value) <= 0) {
    callback(new Error('售价必须大于 0'))
    return
  }
  callback()
}

const editRules = {
  title: [
    { required: true, message: '请输入商品标题', trigger: 'blur' },
    { min: 5, max: 60, message: '标题长度为 5~60 个字符', trigger: 'blur' }
  ],
  price: [{ validator: validatePrice, trigger: 'blur' }]
}

const openEdit = async (item) => {
  editVisible.value = true
  editLoading.value = true
  editDetail.value = null

  try {
    const data = await getProductDetail(item.id)
    editDetail.value = data
    editForm.title = data?.title || ''
    editForm.price = data?.price !== undefined && data?.price !== null ? Number(data.price) : null
    editForm.description = data?.description || ''
  } catch (error) {
    editVisible.value = false
    ElMessage.error(error?.message || '商品信息加载失败，请稍后重试')
  } finally {
    editLoading.value = false
  }
}

const handleSaveEdit = async () => {
  try {
    await editFormRef.value.validate()
  } catch {
    return
  }

  if (!editDetail.value) return

  editSaving.value = true
  try {
    // 更新接口按整条商品提交，未修改的字段沿用详情值
    await updateProduct(editDetail.value.id, {
      title: editForm.title.trim(),
      description: editForm.description.trim(),
      price: editForm.price,
      originalPrice: editDetail.value.originalPrice || null,
      condition: editDetail.value.condition,
      categoryId: editDetail.value.categoryId,
      images: imageArray(editDetail.value.images).join(',')
    })

    ElMessage.success('保存成功')
    editVisible.value = false
    reload()
  } catch (error) {
    ElMessage.error(error?.message || '保存失败，请稍后重试')
  } finally {
    editSaving.value = false
  }
}

// 从商品详情点「管理我的闲置」跳转过来时，直接打开该商品的编辑弹窗
const openEditFromQuery = () => {
  const editId = Number(route.query.edit)
  if (!editId) return

  openEdit({ id: editId })
  // 清掉参数，避免刷新或关闭弹窗后重复弹出
  router.replace({ path: '/mine' })
}

// 首屏同时拉列表和角标
onMounted(() => {
  loadProducts()
  loadCounts()
  openEditFromQuery()
})
</script>

<style scoped lang="scss">
$primary: #4a90e2;
$price-color: #ff6b35;

.mine-page {
  padding: 20px 20px 60px;
  box-sizing: border-box;
  background: #f5f7fb;
  color: #303133;
  font-size: 14px;
  text-align: left;
}

.page-inner {
  max-width: 1200px;
  margin: 0 auto;
}

/* ============ 页头 ============ */
.page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}

.head-text {
  h1 {
    margin: 0 0 6px;
    color: #1f2d3d;
    font-size: 24px;
    font-weight: 700;
  }

  p {
    margin: 0;
    color: #909399;
    font-size: 13px;
  }
}

.publish-entry {
  height: 40px;
  padding: 0 18px;
  border-radius: 8px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 18px rgba(74, 144, 226, 0.3);
  }
}

/* ============ Tab ============ */
.tabs-card {
  padding: 0 20px;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 2px 10px rgba(16, 42, 74, 0.05);
}

.status-tabs {
  :deep(.el-tabs__header) {
    margin: 0;
  }

  :deep(.el-tabs__nav-wrap::after) {
    height: 1px;
    background: #f0f2f5;
  }

  :deep(.el-tabs__item) {
    height: 52px;
    font-size: 14px;
  }
}

.tab-label {
  margin-right: 6px;
}

.tab-count {
  display: inline-block;
  min-width: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: #eef2f7;
  color: #909399;
  font-size: 12px;
  line-height: 18px;
  text-align: center;
}

:deep(.el-tabs__item.is-active) .tab-count {
  background: rgba(74, 144, 226, 0.12);
  color: $primary;
}

/* ============ 状态提示 ============ */
.error-bar {
  margin-top: 16px;
  border-radius: 8px;
}

.content-wrap {
  min-height: 320px;
  margin-top: 16px;
}

/* ============ 商品网格 ============ */
.product-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
}

.product-card {
  position: relative;
  overflow: hidden;
  border: 1px solid #f0f0f0;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  cursor: pointer;
  transition: transform 0.3s ease, box-shadow 0.3s ease;

  &:hover {
    transform: translateY(-6px);
    box-shadow: 0 12px 26px rgba(16, 42, 74, 0.12);
  }
}

.cover {
  position: relative;
  height: 160px;
  overflow: hidden;
  background: #f7f9fc;
}

.cover-img {
  width: 100%;
  height: 100%;
  transition: transform 0.35s ease;

  :deep(.el-image__inner) {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.35s ease;
  }
}

.product-card:hover .cover-img :deep(.el-image__inner) {
  transform: scale(1.05);
}

.cover-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: #f2f4f7;
  color: #c0c4cc;
  font-size: 28px;
}

.status-tag {
  position: absolute;
  top: 10px;
  right: 10px;
}

.card-body {
  padding: 12px;
}

.card-title {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  color: #1f2d3d;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.4;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  min-height: 42px;
}

.card-price {
  margin-top: 8px;
  color: $price-color;
  font-size: 20px;
  font-weight: 700;

  .symbol {
    margin-right: 2px;
    font-size: 14px;
  }
}

.card-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 8px;
  color: #a8abb2;
  font-size: 12px;

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

/* 操作条：默认收起，hover 滑出 */
.card-actions {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  gap: 8px;
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.97);
  box-shadow: 0 -4px 12px rgba(16, 42, 74, 0.08);
  opacity: 0;
  transform: translateY(100%);
  transition: transform 0.25s ease, opacity 0.25s ease;
}

.product-card:hover .card-actions {
  opacity: 1;
  transform: translateY(0);
}

/* ============ 分页 ============ */
.pager {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}

/* ============ 编辑弹窗 ============ */
.edit-wrap {
  min-height: 180px;
}

:deep(.el-form-item__label) {
  padding-bottom: 6px;
}

:deep(.el-input__wrapper),
:deep(.el-textarea__inner) {
  border-radius: 8px;
}

.full-width {
  width: 100%;
}

:deep(.el-dialog) {
  border-radius: 12px;
}

/* ============ 响应式 ============ */
@media (max-width: 1199px) {
  .product-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 991px) {
  .product-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 767px) {
  .mine-page {
    padding: 12px 12px 40px;
  }

  .page-head {
    align-items: center;
  }

  .head-text h1 {
    font-size: 20px;
  }

  .publish-entry {
    height: 36px;
    padding: 0 12px;
  }

  .product-grid {
    grid-template-columns: 1fr;
    gap: 14px;
  }

  .cover {
    height: 180px;
  }

  /* 触屏没有 hover，操作条常驻 */
  .card-actions {
    position: static;
    padding: 0 12px 12px;
    background: transparent;
    box-shadow: none;
    opacity: 1;
    transform: none;
  }
}
</style>
