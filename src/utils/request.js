import axios from 'axios'
import { ElMessage } from 'element-plus'

// 创建axios实例
const service = axios.create({
  baseURL: '/api', // 请求的前缀
  timeout: 5000 // 请求的超时时间
})

// 请求拦截器
service.interceptors.request.use(
  config => {
    // 契约规定：认证信息放在 token 请求头，不是 Authorization
    const token = localStorage.getItem('token')
    if (token) {
      config.headers['token'] = token
    }
    return config
  },
  error => {
    return Promise.reject(error)
  }
)

// 响应拦截器
service.interceptors.response.use(
  response => {
    const { data, config } = response
    // 契约：成功码为字符串 '200'，剥壳后直接把业务数据交给页面
    if (data.code === '200') {
      return data.data
    }

    // 登录态失效：契约用 UNAUTHORIZED，旧后端用 -1，两种都兼容
    if (data.code === 'UNAUTHORIZED' || data.code === '-1') {
      localStorage.removeItem('token')
      localStorage.removeItem('userInfo')
      if (!config.url?.includes('/login')) {
        ElMessage.error(data.msg || '登录已过期，请重新登录')
        window.location.href = '/auth/login'
      }
      return Promise.reject(new Error(data.msg || '登录已过期，请重新登录'))
    }

    // 其余业务错误统一 reject，由页面 catch 后决定如何提示
    return Promise.reject(new Error(data.msg || '请求失败'))
  },
  error => {
    // HTTP 层错误（断网、超时、403 等）只 reject，由页面统一提示，避免重复弹窗
    const msg = error.response?.data?.msg || error.message || '网络异常，请稍后重试'
    return Promise.reject(new Error(msg))
  }
)

export default service
