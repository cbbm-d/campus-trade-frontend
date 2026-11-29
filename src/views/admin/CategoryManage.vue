<template>
  <div class="category-page">
    <!-- 顶部工具条 -->
    <div class="card toolbar">
      <div class="toolbar-info">
        <h2>分类管理</h2>
        <p>管理学生发布商品时可选的分类</p>
      </div>

      <el-button type="primary" :icon="Plus" @click="openAdd">新增分类</el-button>
    </div>

    <!-- 列表卡片 -->
    <div class="card table-card">
      <!-- 加载失败提示（可重试） -->
      <el-alert
        v-if="loadError"
        class="load-error"
        type="error"
        :closable="false"
        show-icon
        title="分类列表加载失败，请检查网络后重试"
      >
        <template #default>
          <el-button link type="primary" @click="loadList">重新加载</el-button>
        </template>
      </el-alert>

      <div class="table-scroll">
        <el-table
          v-loading="loading"
          element-loading-text="加载中..."
          :data="pagedList"
          row-key="id"
          class="category-table"
        >
          <el-table-column prop="id" label="ID" width="60" />

          <el-table-column label="图标" width="80">
            <template #default="{ row }">
              <span class="category-icon">{{ row.icon || '—' }}</span>
            </template>
          </el-table-column>

          <el-table-column prop="name" label="分类名称" min-width="160" show-overflow-tooltip />

          <el-table-column prop="sort" label="排序" width="80">
            <template #default="{ row }">
              {{ row.sort ?? '—' }}
            </template>
          </el-table-column>

          <el-table-column label="状态" width="130">
            <template #default="{ row }">
              <el-switch
                v-model="row.status"
                :active-value="1"
                :inactive-value="0"
                :loading="togglingId === row.id"
                :disabled="togglingId === row.id"
                @change="handleStatusChange(row, $event)"
              />
              <span class="status-text" :class="{ 'is-off': row.status !== 1 }">
                {{ row.status === 1 ? '启用' : '禁用' }}
              </span>
            </template>
          </el-table-column>

          <el-table-column label="操作" width="140" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
              <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
            </template>
          </el-table-column>

          <!-- 空状态 -->
          <template #empty>
            <el-empty description="还没有分类，点击右上角新增">
              <el-button type="primary" :icon="Plus" @click="openAdd">新增分类</el-button>
            </el-empty>
          </template>
        </el-table>
      </div>

      <!-- 分页：数据不足一页时自动隐藏（本地分页，契约接口不带分页参数） -->
      <div v-if="total > pageSize" class="pager">
        <el-pagination
          v-model:current-page="pageNum"
          :page-size="pageSize"
          :total="total"
          layout="total, prev, pager, next"
          background
        />
      </div>
    </div>

    <!-- 新增 / 编辑弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      :title="mode === 'add' ? '新增分类' : '编辑分类'"
      width="480px"
      :close-on-click-modal="false"
      @closed="handleDialogClosed"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="分类名称" prop="name">
          <el-input
            v-model="form.name"
            maxlength="20"
            show-word-limit
            placeholder="请输入分类名称"
          />
        </el-form-item>

        <el-form-item label="图标" prop="icon">
          <el-input v-model="form.icon" maxlength="8" placeholder="填 emoji，如 📚" />
        </el-form-item>

        <el-form-item label="排序" prop="sort">
          <el-input-number
            v-model="form.sort"
            :min="0"
            :max="100"
            controls-position="right"
          />
          <span class="form-tip">数字越小越靠前</span>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">
          {{ submitting ? '保存中...' : '确定' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import {
  getAdminCategoryList,
  addCategory,
  updateCategory,
  toggleCategory,
  deleteCategory
} from '@/api/category'

// ============ 列表状态 ============
const list = ref([])
const loading = ref(false)
const loadError = ref(false)
const togglingId = ref(null)

// 本地分页（契约接口不接收分页参数）
const pageNum = ref(1)
const pageSize = ref(10)
const total = computed(() => list.value.length)
const pagedList = computed(() => {
  const start = (pageNum.value - 1) * pageSize.value
  return list.value.slice(start, start + pageSize.value)
})

// 加载列表
const loadList = async () => {
  loading.value = true
  loadError.value = false
  try {
    const data = await getAdminCategoryList()
    // 拦截器已剥壳，data 就是数组
    list.value = Array.isArray(data) ? data : []

    // 删除后当前页可能越界，回退到最后一页
    const maxPage = Math.max(1, Math.ceil(list.value.length / pageSize.value))
    if (pageNum.value > maxPage) {
      pageNum.value = maxPage
    }
  } catch (error) {
    loadError.value = true
    ElMessage.error(error?.message || '分类列表加载失败')
  } finally {
    loading.value = false
  }
}

onMounted(loadList)

// ============ 弹窗表单 ============
const dialogVisible = ref(false)
const mode = ref('add')
const editingId = ref(null)
const submitting = ref(false)
const formRef = ref(null)

const form = reactive({
  name: '',
  icon: '',
  sort: 0
})

// 名称必填且不能全是空格
const validateName = (rule, value, callback) => {
  if (!value || !value.trim()) {
    callback(new Error('请输入分类名称'))
    return
  }
  callback()
}

const rules = {
  name: [
    { required: true, validator: validateName, trigger: 'blur' },
    { max: 20, message: '分类名称最多 20 个字', trigger: 'blur' }
  ]
}

// 打开新增弹窗
const openAdd = () => {
  mode.value = 'add'
  editingId.value = null
  form.name = ''
  form.icon = ''
  form.sort = 0
  dialogVisible.value = true

  nextTick(() => {
    formRef.value?.clearValidate()
  })
}

// 打开编辑弹窗并回填
const openEdit = (row) => {
  mode.value = 'edit'
  editingId.value = row.id
  form.name = row.name || ''
  form.icon = row.icon || ''
  form.sort = row.sort ?? 0
  dialogVisible.value = true

  nextTick(() => {
    formRef.value?.clearValidate()
  })
}

// 关闭后清理校验状态
const handleDialogClosed = () => {
  formRef.value?.clearValidate()
}

// 提交新增 / 编辑
const handleSubmit = async () => {
  if (submitting.value) return

  try {
    await formRef.value.validate()
  } catch {
    return
  }

  submitting.value = true
  try {
    const payload = {
      name: form.name.trim(),
      icon: form.icon.trim(),
      sort: form.sort
    }

    if (mode.value === 'add') {
      await addCategory(payload)
      ElMessage.success('新增成功')
    } else {
      await updateCategory(editingId.value, payload)
      ElMessage.success('更新成功')
    }

    dialogVisible.value = false
    await loadList()
  } catch (error) {
    ElMessage.error(error?.message || (mode.value === 'add' ? '新增失败' : '更新失败'))
  } finally {
    submitting.value = false
  }
}

// ============ 删除 ============
const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(
      '删除后该分类下的商品将变为"未分类"，确定删除？',
      '删除确认',
      { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' }
    )
  } catch {
    // 用户取消
    return
  }

  try {
    await deleteCategory(row.id)
    ElMessage.success('删除成功')
    await loadList()
  } catch (error) {
    ElMessage.error(error?.message || '删除失败，请稍后重试')
  }
}

// ============ 启用 / 禁用 ============
const handleStatusChange = async (row, value) => {
  const prev = value === 1 ? 0 : 1
  const action = value === 1 ? '启用' : '禁用'

  try {
    await ElMessageBox.confirm(`确定要${action}分类「${row.name}」吗？`, `${action}确认`, {
      type: 'warning'
    })
  } catch {
    // 用户取消，回滚开关状态
    row.status = prev
    return
  }

  togglingId.value = row.id
  try {
    await toggleCategory(row.id)
    ElMessage.success(value === 1 ? '已启用' : '已禁用')
  } catch (error) {
    // 接口失败，回滚开关状态
    row.status = prev
    ElMessage.error(error?.message || `${action}失败，已恢复原状态`)
  } finally {
    togglingId.value = null
  }
}
</script>

<style scoped lang="scss">
.category-page {
  font-size: 14px;
  color: #303133;
  text-align: left;
}

.card {
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(16, 42, 74, 0.06);
}

/* ============ 工具条 ============ */
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px;
  margin-bottom: 16px;
}

.toolbar-info h2 {
  margin: 0 0 4px;
  font-size: 20px;
  font-weight: 600;
  color: #1f2d3d;
}

.toolbar-info p {
  font-size: 13px;
  color: #909399;
}

/* ============ 表格卡片 ============ */
.table-card {
  padding: 16px 20px 20px;
}

.load-error {
  margin-bottom: 12px;
}

/* 窄屏横向滚动 */
.table-scroll {
  overflow-x: auto;
}

.category-table {
  min-width: 720px;
  --el-table-row-hover-bg-color: #f0f6ff;
  --el-table-header-bg-color: #f7f9fc;
  --el-table-border-color: #ebeef5;

  :deep(.el-table__header th) {
    font-weight: 600;
    color: #606266;
  }

  :deep(.el-table__row) {
    transition: background-color 0.2s ease;
  }
}

.category-icon {
  font-size: 24px;
  line-height: 1;
}

.status-text {
  margin-left: 8px;
  font-size: 13px;
  color: #52c41a;

  &.is-off {
    color: #909399;
  }
}

/* 开关配色：启用绿色、禁用灰色 */
:deep(.el-switch) {
  --el-switch-on-color: #52c41a;
  --el-switch-off-color: #c0c4cc;
}

.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

/* ============ 弹窗 ============ */
.form-tip {
  margin-left: 10px;
  font-size: 12px;
  color: #909399;
}

:deep(.el-dialog) {
  border-radius: 12px;
}

:deep(.el-dialog__header) {
  margin-right: 0;
  padding-bottom: 12px;
  border-bottom: 1px solid #f0f2f5;
}

:deep(.el-dialog__title) {
  font-size: 16px;
  font-weight: 600;
  color: #1f2d3d;
}

:deep(.el-dialog__footer) {
  padding-top: 12px;
  border-top: 1px solid #f0f2f5;
}
</style>
