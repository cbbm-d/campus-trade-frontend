<template>
  <div class="assistant-page">
    <!-- 左栏 -->
    <aside class="side-rail">
      <div class="rail-head">
        <h1>AI 助手</h1>
        <p>估价 / 写描述 / 定价建议</p>
      </div>

      <button class="new-chat-btn" :disabled="loading" @click="handleNewChat">
        <span class="new-chat-plus">＋</span> 新对话
      </button>

      <div class="history-block">
        <p class="history-label">历史对话</p>
        <div class="history-list">
          <div
            v-for="session in sortedSessions"
            :key="session.id"
            class="history-item"
            :class="{ active: session.id === activeId }"
            @click="handleSwitchSession(session.id)"
          >
            <div class="history-text">
              <span class="history-title">{{ session.title }}</span>
              <span class="history-time">{{ formatRelative(session.updatedAt) }}</span>
            </div>
            <button
              class="history-delete"
              title="删除对话"
              @click.stop="handleDeleteSession(session.id)"
            >
              ×
            </button>
          </div>
        </div>
      </div>

      <p class="quick-label">快速提问</p>

      <div class="quick-list">
        <button
          v-for="question in quickQuestions"
          :key="question"
          class="quick-chip"
          :disabled="loading"
          @click="sendMessage(question)"
        >
          {{ question }}
        </button>
      </div>

      <div class="rail-tip">AI 建议仅供参考，实际价格以交易双方协商为准</div>
    </aside>

    <!-- 聊天区 -->
    <section class="chat-panel">
      <header class="chat-toolbar">
        <div class="chat-title">
          <span class="title-dot"></span>
          AI 交易助手
        </div>

        <el-button
          text
          class="clear-btn"
          :disabled="!messages.length"
          @click="handleClear"
        >
          清空对话
        </el-button>
      </header>

      <!-- 消息区 -->
      <div ref="messagesRef" class="message-area">
        <!-- 空状态 -->
        <div v-if="!messages.length" class="welcome">
          <div class="welcome-avatar">
            <el-icon><MagicStick /></el-icon>
          </div>
          <h2>你好，我是 AI 交易助手</h2>
          <p>可以帮你写商品描述、估算价格、给出定价建议</p>

          <div class="welcome-actions">
            <button
              v-for="question in suggestionQuestions"
              :key="question"
              class="suggestion-btn"
              @click="sendMessage(question)"
            >
              {{ question }}
            </button>
          </div>
        </div>

        <!-- 消息列表 -->
        <div
          v-for="(msg, index) in messages"
          :key="index"
          class="message-row"
          :class="msg.role"
        >
          <div v-if="msg.role === 'assistant'" class="ai-avatar">
            <el-icon><MagicStick /></el-icon>
          </div>

          <div class="message-main">
            <div class="bubble" :class="{ 'error-bubble': msg.failed }">
              <template v-if="msg.role === 'assistant'">
                <!-- 已输出的内容：保留换行 + 简单加粗 -->
                <span
                  v-if="msg.content"
                  class="bubble-text"
                  v-html="renderContent(msg.content)"
                ></span>

                <!-- 等待首个片段：三个跳动圆点 -->
                <span v-else-if="msg.streaming" class="typing-dots">
                  <i></i><i></i><i></i>
                </span>

                <!-- 流式光标 -->
                <span v-if="msg.streaming && msg.content" class="cursor">▍</span>
              </template>

              <!-- 用户消息纯文本 -->
              <template v-else>{{ msg.content }}</template>
            </div>

            <span class="message-time">{{ msg.time }}</span>
          </div>
        </div>
      </div>

      <!-- 输入区 -->
      <footer class="input-area">
        <div class="input-box" :class="{ focused: inputFocused }">
          <el-input
            v-model="inputValue"
            type="textarea"
            :autosize="{ minRows: 1, maxRows: 4 }"
            resize="none"
            placeholder="描述你的商品，或直接提问…"
            :disabled="loading"
            @focus="inputFocused = true"
            @blur="inputFocused = false"
            @keydown="handleKeydown"
          />

          <el-button
            class="send-btn"
            type="primary"
            circle
            :loading="loading"
            :disabled="!inputValue.trim()"
            @click="sendMessage()"
          >
            <el-icon v-if="!loading"><Promotion /></el-icon>
          </el-button>
        </div>

        <p class="input-tip">Enter 发送，Shift + Enter 换行</p>
      </footer>
    </section>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { MagicStick, Promotion } from '@element-plus/icons-vue'
import { deleteAiSession, getAiSessionMessages, getAiSessions, streamAiChat } from '@/api/ai'

const router = useRouter()

// 左侧快捷提问
const quickQuestions = [
  '高数教材怎么定价',
  '帮我写商品描述',
  '电子产品折旧怎么算',
  '怎么描述瑕疵'
]

// 空对话时的建议问题
const suggestionQuestions = [
  '帮我写一个自行车出售的描述',
  '九成新的机械键盘大概值多少钱',
  '有划痕的平板该怎么描述'
]

// ============ 多会话持久化（服务端） ============
const ACTIVE_KEY = 'ai_assistant_active'

const createSession = () => ({
  id: `conv_${Date.now()}`,
  title: '新对话',
  updatedAt: Date.now(),
  messages: [],
  persisted: false,
  loaded: true
})

const sessions = ref([])
const activeId = ref('')

const sortedSessions = computed(() =>
  [...sessions.value].sort((a, b) => b.updatedAt - a.updatedAt)
)

const activeSession = () =>
  sessions.value.find((session) => session.id === activeId.value) || sessions.value[0]

// 当前会话的消息列表，切换会话时自动跟随
const messages = computed(() => activeSession()?.messages || [])

const inputValue = ref('')
const loading = ref(false)
const inputFocused = ref(false)
const messagesRef = ref(null)

// 服务端时间转本地时间戳，非法值回退当前时间
const normalizeTime = (value) => {
  if (!value) return Date.now()
  const parsed = new Date(value).getTime()
  return Number.isNaN(parsed) ? Date.now() : parsed
}

// 拉取历史会话列表
const loadSessionList = async () => {
  try {
    const data = await getAiSessions()
    sessions.value = (Array.isArray(data) ? data : []).map((item) => ({
      id: item.conversationId,
      title: item.title || '新对话',
      updatedAt: normalizeTime(item.updatedAt),
      messages: [],
      persisted: true,
      loaded: false
    }))
  } catch {
    sessions.value = []
  }
}

// 按需加载某个会话的消息
const ensureMessages = async (session, force = false) => {
  if (!session || !session.persisted) return
  if (!force && session.loaded) return
  try {
    const data = await getAiSessionMessages(session.id)
    session.messages = (Array.isArray(data) ? data : []).map((msg) => ({
      role: msg.role === 'assistant' ? 'assistant' : 'user',
      content: msg.content || '',
      time: msg.createdAt ? formatTime(new Date(msg.createdAt)) : ''
    }))
    session.loaded = true
  } catch {
    session.messages = []
  }
}

watch(activeId, async (id) => {
  if (!id) return
  localStorage.setItem(ACTIVE_KEY, id)
  await ensureMessages(sessions.value.find((session) => session.id === id))
  scrollToBottom()
})

// 中断控制器与运行标识（用于丢弃过期回调）
let controller = null
let runId = 0

const formatTime = (date) =>
  `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`

// 历史列表的时间显示：刚刚 / x分钟前 / x小时前 / 月-日
const formatRelative = (timestamp) => {
  const diff = Date.now() - timestamp
  if (diff < 60 * 1000) return '刚刚'
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / 3600000)}小时前`
  const date = new Date(timestamp)
  return `${date.getMonth() + 1}-${date.getDate()}`
}

// 先转义 HTML，再做 **加粗** 的简单渲染，避免 XSS
const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const renderContent = (text) => escapeHtml(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')

const scrollToBottom = () => {
  nextTick(() => {
    const el = messagesRef.value
    if (el) el.scrollTop = el.scrollHeight
  })
}

// 进入页面时加载历史会话，并恢复上次的会话
onMounted(async () => {
  await loadSessionList()
  if (!sessions.value.length) {
    const session = createSession()
    sessions.value.push(session)
    activeId.value = session.id
  } else {
    const saved = localStorage.getItem(ACTIVE_KEY)
    const target = sessions.value.find((item) => item.id === saved) || sortedSessions.value[0]
    activeId.value = target.id
    await ensureMessages(target)
  }
  localStorage.setItem(ACTIVE_KEY, activeId.value)
  scrollToBottom()
})

// ============ 发送消息 ============
const sendMessage = async (preset) => {
  if (loading.value) return

  const content = (preset ?? inputValue.value).trim()
  if (!content) return

  // 流式接口需要登录态
  if (!localStorage.getItem('token')) {
    ElMessage.warning('请先登录后再使用 AI 助手')
    router.push('/auth/login')
    return
  }

  inputValue.value = ''

  // 更新会话标题（取首条用户消息）与活跃时间
  const session = activeSession()
  if (session) {
    if (session.title === '新对话') {
      session.title = content.length > 20 ? `${content.slice(0, 20)}…` : content
    }
    session.updatedAt = Date.now()
    // 发送后服务端会创建/更新该会话
    session.persisted = true
    session.loaded = true
  }

  const now = formatTime(new Date())
  messages.value.push({ role: 'user', content, time: now })
  messages.value.push({
    role: 'assistant',
    content: '',
    time: now,
    streaming: true,
    failed: false
  })

  const currentRun = ++runId
  loading.value = true
  controller = new AbortController()
  scrollToBottom()

  // 始终操作最后一条 AI 消息
  const aiMessage = () => messages.value[messages.value.length - 1]

  await streamAiChat({
    message: content,
    conversationId: activeId.value,
    signal: controller.signal,

    // 每收到一段文本就追加并滚动
    onDelta: (delta) => {
      if (currentRun !== runId) return
      const msg = aiMessage()
      if (!msg) return
      msg.content += delta
      scrollToBottom()
    },

    onDone: () => {
      if (currentRun !== runId) return
      const msg = aiMessage()
      if (msg) msg.streaming = false
      loading.value = false
      scrollToBottom()
    },

    onError: (error) => {
      if (currentRun !== runId) return
      const msg = aiMessage()
      if (msg) {
        msg.streaming = false
        msg.failed = true
        msg.content = '抱歉，AI 暂时不可用，请稍后重试'
      }
      loading.value = false
      ElMessage.error(error?.message || 'AI 请求失败，请稍后重试')
      scrollToBottom()
    }
  })

  // 主动中断等情况下兜底收尾
  if (currentRun === runId) {
    const msg = aiMessage()
    if (msg) msg.streaming = false
    loading.value = false
    controller = null
    scrollToBottom()
  }
}

// Enter 发送，Shift + Enter 换行；中文输入法组词时不发送
const handleKeydown = (event) => {
  if (event.key !== 'Enter' || event.shiftKey) return
  if (event.isComposing) return
  event.preventDefault()
  sendMessage()
}

// ============ 会话管理 ============
const abortCurrent = () => {
  runId += 1
  controller?.abort()
  controller = null
  loading.value = false
}

// 新建对话
const handleNewChat = () => {
  const session = activeSession()
  if (session && !session.messages.length) return

  abortCurrent()
  const next = createSession()
  sessions.value.unshift(next)
  activeId.value = next.id
  inputValue.value = ''
}

// 切换历史对话
const handleSwitchSession = async (id) => {
  if (id === activeId.value) return
  abortCurrent()
  activeId.value = id
  inputValue.value = ''
  await ensureMessages(sessions.value.find((session) => session.id === id))
  scrollToBottom()
}

// 删除历史对话
const handleDeleteSession = async (id) => {
  const index = sessions.value.findIndex((session) => session.id === id)
  if (index < 0) return

  const wasActive = id === activeId.value
  const target = sessions.value[index]
  if (wasActive) abortCurrent()

  if (target.persisted) {
    try {
      await deleteAiSession(id)
    } catch {
      ElMessage.error('删除失败，请稍后重试')
      return
    }
  }

  sessions.value.splice(index, 1)

  if (!sessions.value.length) {
    const session = createSession()
    sessions.value.push(session)
    activeId.value = session.id
  } else if (wasActive) {
    activeId.value = sortedSessions.value[0].id
  }
  scrollToBottom()
}

// ============ 清空对话 ============
const handleClear = async () => {
  if (!messages.value.length) return

  try {
    await ElMessageBox.confirm('清空后当前对话内容将无法恢复，确定清空？', '清空对话', {
      type: 'warning',
      confirmButtonText: '确定清空',
      cancelButtonText: '取消'
    })
  } catch {
    return
  }

  // 让正在进行中的流回调失效
  runId += 1
  controller?.abort()
  controller = null

  loading.value = false
  inputValue.value = ''
  const session = activeSession()
  if (session) {
    // 服务端会话一并删除，换成新的会话编号
    if (session.persisted) {
      try {
        await deleteAiSession(session.id)
      } catch {
        // 删除失败不影响本地下一次对话
      }
    }
    session.messages = []
    session.title = '新对话'
    session.updatedAt = Date.now()
    session.id = `conv_${Date.now()}`
    session.persisted = false
    session.loaded = true
    activeId.value = session.id
  }
  ElMessage.success('已开启新对话')
}

onBeforeUnmount(() => {
  // 离开页面时中断流式请求，历史已由服务端保存
  runId += 1
  controller?.abort()
})
</script>

<style scoped lang="scss">
$primary: #4a90e2;
$ai-color: #7c3aed;

.assistant-page {
  display: flex;
  height: calc(100vh - 124px);
  min-height: 480px;
  background: #fff;
  color: #303133;
  font-size: 14px;
  text-align: left;
}

/* ============ 左栏 ============ */
.side-rail {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  width: 260px;
  padding: 24px 20px;
  box-sizing: border-box;
  border-right: 1px solid #eef1f6;
  background: #fafbfe;
}

.rail-head {
  h1 {
    margin: 0;
    color: #1f2d3d;
    font-size: 18px;
    font-weight: 700;
  }

  p {
    margin: 6px 0 0;
    color: #909399;
    font-size: 12px;
  }
}

.quick-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 8px;
}

.quick-chip {
  padding: 10px 14px;
  border: 1px solid #e4ebf5;
  border-radius: 999px;
  background: #fff;
  color: #4a4f57;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover:not(:disabled) {
    border-color: $primary;
    color: $primary;
    transform: translateY(-2px);
    box-shadow: 0 6px 14px rgba(74, 144, 226, 0.16);
  }

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
}

.rail-tip {
  margin-top: auto;
  padding: 12px;
  border: 1px dashed #e4ebf5;
  border-radius: 10px;
  background: #fff;
  color: #a8abb2;
  font-size: 12px;
  line-height: 1.6;
}

/* ============ 历史会话 ============ */
.new-chat-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: 18px;
  padding: 10px 0;
  border: 1px solid $primary;
  border-radius: 10px;
  background: #fff;
  color: $primary;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover:not(:disabled) {
    background: rgba(74, 144, 226, 0.08);
  }

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
}

.new-chat-plus {
  font-size: 15px;
  line-height: 1;
}

.history-block {
  display: flex;
  flex-direction: column;
  min-height: 0;
  margin-top: 18px;
}

.history-label,
.quick-label {
  margin: 0 0 8px;
  color: #909399;
  font-size: 12px;
}

.quick-label {
  margin-top: 18px;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 232px;
  overflow-y: auto;
}

.history-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s ease;

  &:hover {
    background: #eef3fb;
  }

  &.active {
    background: rgba(74, 144, 226, 0.12);
  }
}

.history-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.history-title {
  overflow: hidden;
  color: #303133;
  font-size: 13px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.history-time {
  margin-top: 2px;
  color: #a8abb2;
  font-size: 11px;
}

.history-delete {
  visibility: hidden;
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: #a8abb2;
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
}

.history-item:hover .history-delete {
  visibility: visible;
}

.history-delete:hover {
  color: #f56c6c;
  background: #fff;
}

/* ============ 聊天区 ============ */
.chat-panel {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.chat-toolbar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  height: 56px;
  padding: 0 20px;
  border-bottom: 1px solid #eef1f6;
}

.chat-title {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #1f2d3d;
  font-size: 14px;
  font-weight: 600;
}

.title-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: linear-gradient(135deg, #7c3aed, #a78bfa);
  box-shadow: 0 0 8px rgba(124, 58, 237, 0.5);
}

.clear-btn {
  color: #909399;
  font-size: 13px;

  &:hover:not(:disabled) {
    color: #f56c6c;
  }
}

/* ============ 消息区 ============ */
.message-area {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
  background: #fbfcfe;
  scroll-behavior: smooth;

  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-thumb {
    border-radius: 3px;
    background: #d8dee9;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }
}

/* 欢迎空状态 */
.welcome {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  text-align: center;
}

.welcome-avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: linear-gradient(135deg, #7c3aed, #a78bfa);
  color: #fff;
  font-size: 26px;
  box-shadow: 0 8px 20px rgba(124, 58, 237, 0.28);
}

.welcome h2 {
  margin: 16px 0 8px;
  color: #1f2d3d;
  font-size: 20px;
}

.welcome p {
  margin: 0 0 22px;
  color: #909399;
  font-size: 13px;
}

.welcome-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  max-width: 560px;
}

.suggestion-btn {
  padding: 9px 16px;
  border: 1px solid #e4ebf5;
  border-radius: 999px;
  background: #fff;
  color: #4a4f57;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    border-color: $ai-color;
    color: $ai-color;
    transform: translateY(-2px);
    box-shadow: 0 6px 14px rgba(124, 58, 237, 0.14);
  }
}

/* 消息行 */
.message-row {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
  animation: fade-up 0.3s ease both;

  &.user {
    justify-content: flex-end;

    .message-main {
      align-items: flex-end;
    }

    .bubble {
      border-top-right-radius: 4px;
      background: linear-gradient(135deg, #4a90e2, #63a4ef);
      box-shadow: 0 4px 14px rgba(74, 144, 226, 0.24);
      color: #fff;
    }
  }
}

.ai-avatar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, #7c3aed, #a78bfa);
  color: #fff;
  font-size: 16px;
}

.message-main {
  display: flex;
  flex-direction: column;
  max-width: 70%;
  min-width: 0;
}

.bubble {
  padding: 10px 14px;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(16, 42, 74, 0.06);
  font-size: 14px;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
}

.message-row.assistant .bubble {
  border-top-left-radius: 4px;
}

.error-bubble {
  background: #fff1f0 !important;
  color: #f56c6c !important;
  box-shadow: none !important;
}

.bubble-text {
  :deep(strong) {
    font-weight: 700;
  }
}

.message-time {
  margin-top: 6px;
  color: #a8abb2;
  font-size: 12px;
}

/* 流式光标 */
.cursor {
  margin-left: 2px;
  color: $ai-color;
  animation: blink 1s step-end infinite;
}

/* 等待首字：三个跳动圆点 */
.typing-dots {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 20px;

  i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #b39ddb;
    animation: bounce 0.9s infinite ease-in-out;

    &:nth-child(2) {
      animation-delay: 0.15s;
    }

    &:nth-child(3) {
      animation-delay: 0.3s;
    }
  }
}

/* ============ 输入区 ============ */
.input-area {
  flex-shrink: 0;
  padding: 16px 20px 14px;
  border-top: 1px solid #eef1f6;
  background: #fff;
}

.input-box {
  display: flex;
  align-items: flex-end;
  gap: 10px;
  padding: 6px 8px 6px 12px;
  border: 1px solid #e4ebf5;
  border-radius: 12px;
  background: #fff;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;

  &.focused {
    border-color: $primary;
    box-shadow: 0 0 0 3px rgba(74, 144, 226, 0.12);
  }

  :deep(.el-textarea__inner) {
    padding: 4px 0;
    border: none;
    background: transparent;
    box-shadow: none;
    font-size: 14px;
    line-height: 1.6;
  }
}

.send-btn {
  flex-shrink: 0;
  width: 38px;
  height: 38px;
  margin-bottom: 2px;
  border-radius: 50%;
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover:not(.is-disabled) {
    transform: translateY(-2px);
    box-shadow: 0 8px 16px rgba(74, 144, 226, 0.32);
  }
}

.input-tip {
  margin: 8px 0 0;
  color: #a8abb2;
  font-size: 12px;
}

/* ============ 动画 ============ */
@keyframes blink {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0;
  }
}

@keyframes bounce {
  0%,
  80%,
  100% {
    transform: translateY(0);
    opacity: 0.5;
  }

  40% {
    transform: translateY(-4px);
    opacity: 1;
  }
}

@keyframes fade-up {
  from {
    opacity: 0;
    transform: translateY(8px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* ============ 响应式 ============ */
@media (max-width: 767px) {
  .side-rail {
    display: none;
  }

  .message-area {
    padding: 16px;
  }

  .message-main {
    max-width: 85%;
  }

  .input-area {
    padding: 12px 14px 10px;
  }
}
</style>
