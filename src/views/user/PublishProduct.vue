<template>
  <div class="publish-page">
    <div class="page-inner">
      <!-- 页头 -->
      <header class="page-head">
        <h1>发布闲置</h1>
        <p>填写越详细，卖得越快</p>
      </header>

      <div class="publish-card">
        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          class="publish-form"
        >
          <!-- 区块 1：图片 -->
          <section class="form-section">
            <div class="section-head">
              <h2>商品图片</h2>
              <span class="section-tip">最多 5 张，第一张为封面</span>
            </div>

            <div class="image-list">
              <div v-for="(img, index) in images" :key="img" class="image-item">
                <el-image :src="previewUrl(img)" fit="cover" class="image-thumb">
                  <template #error>
                    <div class="thumb-error">
                      <el-icon><Picture /></el-icon>
                    </div>
                  </template>
                </el-image>

                <span v-if="index === 0" class="cover-badge">封面</span>

                <button type="button" class="image-remove" @click="removeImage(index)">
                  <el-icon><Close /></el-icon>
                </button>
              </div>

              <!-- 上传进度 -->
              <div v-if="uploading" class="image-item upload-progress">
                <el-progress type="circle" :percentage="uploadPercent" :width="64" />
                <span class="progress-text">上传中</span>
              </div>

              <!-- 添加入口 -->
              <el-upload
                v-if="images.length < maxImages && !uploading"
                ref="uploadRef"
                class="upload-entry"
                :auto-upload="false"
                :show-file-list="false"
                accept=".jpg,.jpeg,.png,.webp"
                :on-change="handleFileChange"
              >
                <div class="upload-inner">
                  <el-icon><Plus /></el-icon>
                  <span>添加图片</span>
                </div>
              </el-upload>
            </div>
          </section>

          <!-- 区块 2：基本信息 -->
          <section class="form-section">
            <h2 class="section-title">基本信息</h2>

            <el-form-item label="商品标题" prop="title">
              <div class="title-row">
                <el-input
                  v-model="form.title"
                  maxlength="60"
                  show-word-limit
                  placeholder="例如：九成新 高数教材 第七版"
                />
                <el-button
                  class="ai-small-btn"
                  :loading="titleLoading"
                  :disabled="titleLoading"
                  @click="handleAiTitle"
                >
                  <el-icon><MagicStick /></el-icon>
                  AI 帮我写
                </el-button>
              </div>
            </el-form-item>

            <el-form-item label="所属分类" prop="categoryId">
              <el-select
                v-model="form.categoryId"
                class="full-width"
                placeholder="请选择分类"
                :loading="categoryLoading"
                no-data-text="暂无分类"
              >
                <el-option
                  v-for="cat in categories"
                  :key="cat.id"
                  :label="cat.name"
                  :value="cat.id"
                />
              </el-select>
            </el-form-item>

            <el-form-item label="商品成色" prop="condition">
              <el-radio-group v-model="form.condition" class="condition-group">
                <el-radio
                  v-for="opt in conditionOptions"
                  :key="opt.value"
                  :value="opt.value"
                  class="condition-card"
                >
                  <span class="cond-label">{{ opt.label }}</span>
                  <span class="cond-desc">{{ opt.desc }}</span>
                </el-radio>
              </el-radio-group>
            </el-form-item>
          </section>

          <!-- 区块 3：价格 -->
          <section class="form-section">
            <div class="section-head">
              <h2>价格</h2>

              <el-button
                class="ai-estimate-btn"
                :loading="estimateLoading"
                :disabled="estimateLoading"
                @click="handleEstimate"
              >
                <el-icon><MagicStick /></el-icon>
                AI 智能估价
              </el-button>
            </div>

            <el-row :gutter="20">
              <el-col :xs="24" :sm="12">
                <el-form-item label="售价" prop="price">
                  <el-input-number
                    v-model="form.price"
                    class="full-width"
                    :min="0.01"
                    :max="999999"
                    :precision="2"
                    :step="1"
                    controls-position="right"
                    placeholder="请输入售价"
                  />
                </el-form-item>
              </el-col>

              <el-col :xs="24" :sm="12">
                <el-form-item label="原价" prop="originalPrice">
                  <el-input-number
                    v-model="form.originalPrice"
                    class="full-width"
                    :min="0"
                    :max="999999"
                    :precision="2"
                    :step="1"
                    controls-position="right"
                    placeholder="选填"
                  />
                </el-form-item>
              </el-col>
            </el-row>
          </section>

          <!-- 区块 4：描述 -->
          <section class="form-section">
            <div class="section-head">
              <h2>商品描述</h2>

              <el-button
                class="ai-desc-btn"
                :loading="describeLoading"
                :disabled="describeLoading"
                @click="handleGenerateDescription"
              >
                <el-icon><MagicStick /></el-icon>
                {{ describeLoading ? '生成中…' : 'AI 一键生成描述' }}
              </el-button>
            </div>

            <el-form-item prop="description">
              <el-input
                v-model="form.description"
                type="textarea"
                :rows="6"
                maxlength="500"
                show-word-limit
                placeholder="介绍一下商品的使用情况、配件、交易方式…"
              />
            </el-form-item>

            <p class="desc-tip">建议写清：使用时长、磨损情况、配件是否齐全、交易方式</p>
          </section>

          <!-- 操作区 -->
          <div class="form-actions">
            <el-button class="cancel-btn" @click="handleCancel">取消</el-button>
            <el-button
              type="primary"
              class="publish-btn"
              :loading="publishing"
              :disabled="publishing"
              @click="handlePublish"
            >
              {{ publishing ? '发布中...' : '发布' }}
            </el-button>
          </div>
        </el-form>
      </div>
    </div>

    <!-- AI 估价结果弹窗 -->
    <el-dialog
      v-model="aiDialogVisible"
      title="AI 估价建议"
      width="520px"
      :close-on-click-modal="false"
    >
      <div class="ai-result">{{ displayAiResult }}</div>

      <template #footer>
        <el-button @click="aiDialogVisible = false">知道了</el-button>
        <el-button type="primary" @click="applyAiPrice">采用此价格</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Close, Picture, MagicStick } from '@element-plus/icons-vue'
import { getCategoryList } from '@/api/category'
import { publishProduct } from '@/api/product'
import { describeProduct, estimateProduct } from '@/api/ai'
import { uploadProductImage } from '@/api/file'
import { fileBaseUrl } from '@/config'

const router = useRouter()

// ============ 表单 ============
const formRef = ref(null)
const form = reactive({
  title: '',
  categoryId: null,
  condition: null,
  price: null,
  originalPrice: null,
  description: ''
})

// 售价必须大于 0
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

const rules = {
  title: [
    { required: true, message: '请输入商品标题', trigger: 'blur' },
    { min: 5, max: 60, message: '标题长度为 5~60 个字符', trigger: 'blur' }
  ],
  categoryId: [{ required: true, message: '请选择所属分类', trigger: 'change' }],
  condition: [{ required: true, message: '请选择商品成色', trigger: 'change' }],
  price: [{ validator: validatePrice, trigger: 'blur' }]
}

const conditionOptions = [
  { value: 1, label: '全新', desc: '未拆封或从未使用' },
  { value: 2, label: '九成新', desc: '轻微使用痕迹' },
  { value: 3, label: '八成新', desc: '有明显使用痕迹' },
  { value: 4, label: '七成新以下', desc: '磨损明显但不影响使用' }
]

// ============ 分类 ============
const categories = ref([])
const categoryLoading = ref(false)

const loadCategories = async () => {
  categoryLoading.value = true
  try {
    const data = await getCategoryList()
    categories.value = Array.isArray(data) ? data : []
  } catch (error) {
    ElMessage.error(error?.message || '分类加载失败，请稍后重试')
  } finally {
    categoryLoading.value = false
  }
}

// ============ 图片上传 ============
const uploadRef = ref(null)
const images = ref([])
const maxImages = 5
const uploading = ref(false)
const uploadPercent = ref(0)

const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

const previewUrl = (path) => {
  if (!path) return ''
  if (/^https?:\/\//.test(path)) return path
  return `${fileBaseUrl}${path.startsWith('/') ? '' : '/'}${path}`
}

const removeImage = (index) => {
  images.value.splice(index, 1)
}

// 选图后立即上传
const handleFileChange = async (uploadFile) => {
  const raw = uploadFile?.raw
  if (!raw) return

  if (!allowedTypes.includes(raw.type)) {
    ElMessage.warning('仅支持 jpg、png、webp 格式的图片')
    uploadRef.value?.clearFiles()
    return
  }

  if (raw.size > 5 * 1024 * 1024) {
    ElMessage.warning('图片大小不能超过 5MB')
    uploadRef.value?.clearFiles()
    return
  }

  if (images.value.length >= maxImages) {
    ElMessage.warning(`最多上传 ${maxImages} 张图片`)
    uploadRef.value?.clearFiles()
    return
  }

  uploading.value = true
  uploadPercent.value = 0

  try {
    const data = await uploadProductImage(raw, (percent) => {
      uploadPercent.value = percent
    })

    // 拦截器已剥壳，data.filePath 是相对路径
    if (!data?.filePath) {
      ElMessage.error('图片上传失败，请稍后重试')
      return
    }

    images.value.push(data.filePath)
  } catch (error) {
    ElMessage.error(error?.message || '图片上传失败，请稍后重试')
  } finally {
    uploading.value = false
    uploadPercent.value = 0
    uploadRef.value?.clearFiles()
  }
}

// ============ AI 能力 ============
const describeLoading = ref(false)
const titleLoading = ref(false)
const estimateLoading = ref(false)
const aiDialogVisible = ref(false)
const aiResult = ref('')

// 从接口返回中取文本（约定 data.content）
const pickContent = (data) => (typeof data === 'string' ? data : data?.content)

// 生成描述
const handleGenerateDescription = async () => {
  if (describeLoading.value) return

  if (!form.title.trim()) {
    ElMessage.warning('请先填写商品标题')
    return
  }
  if (!form.condition) {
    ElMessage.warning('请先选择商品成色')
    return
  }

  describeLoading.value = true
  try {
    const data = await describeProduct({
      productName: form.title.trim(),
      condition: form.condition
    })

    const content = pickContent(data)
    if (!content) {
      ElMessage.warning('AI 没有生成内容，请稍后重试')
      return
    }

    form.description = content
    ElMessage.success('已生成商品描述')
  } catch (error) {
    ElMessage.error(error?.message || 'AI 生成失败，请稍后重试')
  } finally {
    describeLoading.value = false
  }
}

// 生成标题：契约只有描述生成接口，这里取首句作为标题
const handleAiTitle = async () => {
  if (titleLoading.value) return

  if (!form.condition) {
    ElMessage.warning('请先选择商品成色')
    return
  }

  titleLoading.value = true
  try {
    const data = await describeProduct({
      productName: form.title.trim(),
      condition: form.condition
    })

    const content = pickContent(data)
    if (!content) {
      ElMessage.warning('AI 没有生成内容，请稍后重试')
      return
    }

    const firstLine = content.split(/\n|[。！!]/)[0].trim()
    if (!firstLine) {
      ElMessage.warning('AI 没有生成可用标题')
      return
    }

    form.title = firstLine.slice(0, 60)
    formRef.value?.validateField('title')
    ElMessage.success('已生成标题')
  } catch (error) {
    ElMessage.error(error?.message || 'AI 生成失败，请稍后重试')
  } finally {
    titleLoading.value = false
  }
}

// AI 估价
const handleEstimate = async () => {
  if (estimateLoading.value) return

  if (!form.title.trim()) {
    ElMessage.warning('请先填写商品标题')
    return
  }
  if (!form.condition) {
    ElMessage.warning('请先选择商品成色')
    return
  }

  estimateLoading.value = true
  try {
    const data = await estimateProduct({
      productName: form.title.trim(),
      originalPrice: form.originalPrice || 0,
      condition: form.condition
    })

    const content = pickContent(data)
    aiResult.value = content || '暂无建议'
    aiDialogVisible.value = true
  } catch (error) {
    ElMessage.error(error?.message || 'AI 估价失败，请稍后重试')
  } finally {
    estimateLoading.value = false
  }
}

// 弹窗展示时去掉 Markdown 加粗符号
const displayAiResult = computed(() => (aiResult.value || '暂无建议').replace(/\*\*/g, ''))

// 从 AI 建议里提取价格：优先「建议售价：¥xx」，其次任意 ¥xx，最后「x-y 元」取中位
const extractPrice = (text) => {
  const plain = String(text || '').replace(/\*\*/g, '')

  const recommended = plain.match(/建议售价\s*[:：]\s*[¥￥]?\s*(\d+(?:\.\d+)?)/)
  if (recommended) return Number(recommended[1])

  const symbol = plain.match(/[¥￥]\s*(\d+(?:\.\d+)?)/)
  if (symbol) return Number(symbol[1])

  const range = plain.match(/(\d+(?:\.\d+)?)\s*[-~～至到]\s*(\d+(?:\.\d+)?)\s*元/)
  if (range) {
    const average = (Number(range[1]) + Number(range[2])) / 2
    return Math.round(average * 100) / 100
  }

  return null
}

// 采用建议价格
const applyAiPrice = () => {
  const price = extractPrice(aiResult.value)

  if (!price || price <= 0) {
    ElMessage.warning('没有从建议中识别到价格，请手动填写')
    return
  }

  form.price = price
  aiDialogVisible.value = false
  formRef.value?.validateField('price')
  ElMessage.success('已填入建议价格 ¥' + price)
}

// ============ 发布 ============
const publishing = ref(false)

const handlePublish = async () => {
  if (publishing.value) return

  // 未登录先跳登录
  if (!localStorage.getItem('token')) {
    ElMessage.warning('请先登录')
    router.push('/auth/login')
    return
  }

  try {
    await formRef.value.validate()
  } catch {
    return
  }

  if (!images.value.length) {
    ElMessage.warning('请至少上传一张商品图片')
    return
  }

  if (uploading.value) {
    ElMessage.warning('图片上传中，请稍候')
    return
  }

  publishing.value = true
  try {
    await publishProduct({
      title: form.title.trim(),
      description: form.description.trim(),
      price: form.price,
      originalPrice: form.originalPrice || null,
      condition: form.condition,
      categoryId: form.categoryId,
      images: images.value.join(',')
    })

    ElMessage.success('发布成功，等待管理员审核')
    router.push('/mine')
  } catch (error) {
    ElMessage.error(error?.message || '发布失败，请稍后重试')
  } finally {
    publishing.value = false
  }
}

// 取消发布
const handleCancel = async () => {
  try {
    await ElMessageBox.confirm('放弃本次发布？已填写的内容将不会保存', '提示', {
      type: 'warning',
      confirmButtonText: '放弃发布',
      cancelButtonText: '继续编辑'
    })
  } catch {
    return
  }

  router.back()
}

// 进入页面加载分类（未登录时在提交环节再拦截）
onMounted(() => {
  loadCategories()
})
</script>

<style scoped lang="scss">
$primary: #4a90e2;
$ai-color: #7c3aed;
$ai-bg: #f5f0ff;
$ai-border: #d9c8ff;

.publish-page {
  padding: 20px 20px 100px;
  box-sizing: border-box;
  background: #f5f7fb;
  color: #303133;
  font-size: 14px;
  text-align: left;
}

.page-inner {
  max-width: 900px;
  margin: 0 auto;
}

.page-head {
  margin-bottom: 16px;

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

.publish-card {
  padding: 32px;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 2px 12px rgba(16, 42, 74, 0.06);
}

.form-section {
  margin-bottom: 26px;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;

  h2 {
    margin: 0;
    color: #1f2d3d;
    font-size: 16px;
    font-weight: 600;
  }
}

.section-title {
  margin: 0 0 14px;
  color: #1f2d3d;
  font-size: 16px;
  font-weight: 600;
}

.section-tip {
  color: #a8abb2;
  font-size: 12px;
}

/* ============ 图片 ============ */
.image-list {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.image-item {
  position: relative;
  width: 140px;
  height: 140px;
  overflow: hidden;
  border: 1px solid #ebeef5;
  border-radius: 10px;
  background: #f7f9fc;
}

.image-thumb {
  width: 100%;
  height: 100%;

  :deep(.el-image__inner) {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.thumb-error {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  color: #c0c4cc;
  font-size: 24px;
}

.cover-badge {
  position: absolute;
  top: 0;
  left: 0;
  padding: 2px 10px;
  border-radius: 0 0 8px 0;
  background: $primary;
  color: #fff;
  font-size: 12px;
}

.image-remove {
  position: absolute;
  top: 6px;
  right: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.45);
  color: #fff;
  font-size: 12px;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.2s ease, background-color 0.2s ease;
}

.image-item:hover .image-remove {
  opacity: 1;
  background: rgba(0, 0, 0, 0.65);
}

.upload-progress {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.progress-text {
  color: #909399;
  font-size: 12px;
}

.upload-entry {
  :deep(.el-upload) {
    width: 140px;
    height: 140px;
  }
}

.upload-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 140px;
  height: 140px;
  border: 1px dashed #dcdfe6;
  border-radius: 10px;
  background: #fafbfc;
  color: #909399;
  font-size: 13px;
  transition: border-color 0.25s ease, color 0.25s ease, background-color 0.25s ease,
    transform 0.25s ease;

  &:hover {
    border-color: $primary;
    background: #f0f6ff;
    color: $primary;
    transform: translateY(-2px);
  }

  .el-icon {
    font-size: 22px;
  }
}

/* ============ 表单 ============ */
:deep(.el-form-item) {
  margin-bottom: 18px;
}

:deep(.el-form-item__label) {
  padding-bottom: 6px;
  color: #303133;
  font-size: 14px;
}

:deep(.el-input__wrapper),
:deep(.el-textarea__inner) {
  border-radius: 8px;
}

:deep(.el-textarea__inner) {
  padding: 12px;
  line-height: 1.7;
}

.title-row {
  display: flex;
  gap: 10px;
  width: 100%;

  .el-input {
    flex: 1;
  }
}

.full-width {
  width: 100%;
}

/* AI 按钮（浅紫 + hover 发光） */
.ai-small-btn,
.ai-estimate-btn,
.ai-desc-btn {
  flex-shrink: 0;
  border-radius: 8px;
  --el-button-bg-color: #{$ai-bg};
  --el-button-border-color: #{$ai-border};
  --el-button-text-color: #{$ai-color};
  --el-button-hover-bg-color: #ede4ff;
  --el-button-hover-border-color: #b99bff;
  --el-button-hover-text-color: #6d28d9;
  --el-button-active-bg-color: #e4d7ff;
  --el-button-active-border-color: #a78bfa;
  transition: transform 0.25s ease, box-shadow 0.25s ease;

  &:not(.is-disabled):hover {
    transform: translateY(-1px);
    box-shadow: 0 0 14px rgba(124, 58, 237, 0.45);
  }
}

.ai-small-btn {
  height: 32px;
  padding: 0 12px;
  font-size: 13px;
}

.ai-estimate-btn,
.ai-desc-btn {
  height: 34px;
  padding: 0 14px;
  font-size: 13px;
}

/* 成色卡片 */
.condition-group {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  width: 100%;
}

:deep(.condition-card.el-radio) {
  display: flex;
  align-items: flex-start;
  height: auto;
  margin: 0;
  padding: 12px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  background: #fff;
  transition: border-color 0.2s ease, background-color 0.2s ease, transform 0.2s ease,
    box-shadow 0.2s ease;

  .el-radio__input {
    display: none;
  }

  .el-radio__label {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-left: 0;
    white-space: normal;
  }

  &:hover {
    border-color: $primary;
    transform: translateY(-1px);
    box-shadow: 0 4px 10px rgba(74, 144, 226, 0.12);
  }

  &.is-checked {
    border-color: $primary;
    background: #f0f6ff;
  }
}

.cond-label {
  color: #1f2d3d;
  font-size: 14px;
  font-weight: 600;
}

.cond-desc {
  color: #909399;
  font-size: 12px;
  line-height: 1.4;
}

.desc-tip {
  margin: 0;
  color: #a8abb2;
  font-size: 12px;
}

/* ============ 操作区 ============ */
.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 28px;
  padding-top: 20px;
  border-top: 1px solid #f0f2f5;
}

.cancel-btn,
.publish-btn {
  height: 48px;
  border-radius: 8px;
  font-size: 15px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-2px);
  }
}

.cancel-btn {
  width: 100px;
}

.publish-btn {
  width: 200px;

  &:not(.is-disabled):hover {
    box-shadow: 0 8px 18px rgba(74, 144, 226, 0.3);
  }
}

/* ============ AI 弹窗 ============ */
.ai-result {
  max-height: 360px;
  overflow-y: auto;
  color: #4a4f57;
  font-size: 14px;
  line-height: 1.8;
  white-space: pre-wrap;
  word-break: break-word;
}

:deep(.el-dialog) {
  border-radius: 12px;
}

/* ============ 响应式 ============ */
@media (max-width: 991px) {
  .condition-group {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 767px) {
  .publish-page {
    padding: 12px 12px 100px;
  }

  .publish-card {
    padding: 16px;
  }

  .section-head {
    flex-wrap: wrap;
  }

  .title-row {
    flex-direction: column;
    gap: 8px;
  }

  .ai-small-btn {
    align-self: flex-start;
  }

  .image-remove {
    opacity: 1;
  }

  .form-actions {
    justify-content: space-between;
  }

  .publish-btn {
    width: 60%;
  }
}
</style>
