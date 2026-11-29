import request from '@/utils/request'

/**
 * 用户登录
 * POST /api/user/login
 * @param {{ username: string, password: string }} data username 可以是用户名或邮箱
 * @returns {Promise<{ token: string, roleType: string, userInfo: Object }>}
 */
export function login(data) {
  return request.post('/user/login', data)
}

/**
 * 用户注册
 * POST /api/user/add
 * @param {Object} data 必填 username/email/password/confirmPassword，选填 nickname/phone/gender/birthday
 * @returns {Promise<Object>} 新建用户信息
 */
export function register(data) {
  return request.post('/user/add', data)
}

/**
 * 获取当前登录用户信息（需登录）
 * GET /api/user/current
 * @returns {Promise<Object>} UserDetailResponseDTO
 */
export function getCurrentUser() {
  return request.get('/user/current')
}