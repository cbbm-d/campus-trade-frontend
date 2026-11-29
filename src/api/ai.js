import request from '@/utils/request'

/**
 * AI 生成商品描述
 * POST /api/ai-assistant/describe
 * @param {{ productName: string, condition: number }} data
 * @returns {Promise<{ content: string }>}
 */
export function describeProduct(data) {
  // 大模型同步生成需要较长时间，单独放宽超时（全局默认 5s）
  return request.post('/ai-assistant/describe', data, { timeout: 60000 })
}

/**
 * AI 估价
 * POST /api/ai-assistant/estimate
 * @param {{ productName: string, originalPrice: number, condition: number }} data
 * @returns {Promise<{ content: string }>}
 */
export function estimateProduct(data) {
  // 大模型同步生成需要较长时间，单独放宽超时（全局默认 5s）
  return request.post('/ai-assistant/estimate', data, { timeout: 60000 })
}

/**
 * 历史会话列表
 * GET /api/ai-assistant/sessions
 * @returns {Promise<Array<{ conversationId: string, title: string, updatedAt: string }>>}
 */
export function getAiSessions() {
  return request.get('/ai-assistant/sessions')
}

/**
 * 某个会话的消息记录
 * GET /api/ai-assistant/sessions/{conversationId}
 * @param {string} conversationId
 * @returns {Promise<Array<{ role: string, content: string, createdAt: string }>>}
 */
export function getAiSessionMessages(conversationId) {
  return request.get(`/ai-assistant/sessions/${conversationId}`)
}

/**
 * 删除历史会话
 * DELETE /api/ai-assistant/sessions/{conversationId}
 * @param {string} conversationId
 */
export function deleteAiSession(conversationId) {
  return request.delete(`/ai-assistant/sessions/${conversationId}`)
}

/**
 * AI 流式对话（SSE）
 * POST /api/ai-assistant/stream
 *
 * 说明：浏览器端 axios 无法读取可读流，这里必须用原生 fetch。
 * 事件格式：
 *   event: message  data: {"code":"200","msg":"ok","data":{"content":"片段"}}
 *   event: done     data: [DONE]
 *   event: error    data: 错误信息
 *
 * @param {Object} options
 * @param {string} options.message 用户消息
 * @param {string} options.conversationId 会话 ID
 * @param {(delta: string) => void} options.onDelta 收到文本片段
 * @param {() => void} [options.onDone] 正常结束
 * @param {(error: Error) => void} [options.onError] 出错
 * @param {AbortSignal} [options.signal] 用于中断
 */
export async function streamAiChat({
  message,
  conversationId,
  onDelta,
  onDone,
  onError,
  signal
}) {
  let response

  try {
    response = await fetch('/api/ai-assistant/stream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        token: localStorage.getItem('token') || ''
      },
      body: JSON.stringify({ message, conversationId }),
      signal
    })
  } catch (error) {
    // 用户主动中断，不算错误
    if (error.name === 'AbortError') return
    onError?.(error)
    return
  }

  if (!response.ok || !response.body) {
    onError?.(new Error(`HTTP ${response.status}`))
    return
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let finished = false

  try {
    // 持续读取字节流，按 SSE 规则（空行 \n\n 分隔）切分事件
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      // stream: true 保证多字节中文被拆包时不乱码
      buffer += decoder.decode(value, { stream: true })

      const parts = buffer.split('\n\n')
      // 最后一段可能不完整，留到下次拼接
      buffer = parts.pop() ?? ''

      for (const part of parts) {
        const lines = part.split('\n')
        let event = ''
        let dataStr = ''

        for (const line of lines) {
          if (line.startsWith('event:')) {
            event = line.substring(6).trim()
          } else if (line.startsWith('data:')) {
            // 只去掉首个 "data:" 前缀，JSON 内部的冒号要保留
            dataStr = line.substring(5).trim()
          }
        }

        if (event === 'message') {
          if (!dataStr) continue
          try {
            const chunk = JSON.parse(dataStr)
            if (chunk.code === '200' && chunk.data?.content) {
              onDelta?.(chunk.data.content)
            }
          } catch {
            // 忽略无法解析的片段，避免整条流中断
          }
        } else if (event === 'done') {
          if (!finished) {
            finished = true
            onDone?.()
          }
        } else if (event === 'error') {
          if (!finished) {
            finished = true
            onError?.(new Error(dataStr || 'AI 服务异常'))
          }
          return
        }
      }
    }

    if (!finished) onDone?.()
  } catch (error) {
    // 已收到 done 事件后连接再断开，说明回复已完整，不应覆盖成错误提示
    if (error.name !== 'AbortError' && !finished) {
      onError?.(error)
    }
  } finally {
    reader.releaseLock?.()
  }
}
