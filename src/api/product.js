import request from '@/utils/request'

/**
 * 商品列表（公开，分页）
 * GET /api/product/list
 * @param {{ pageNum: number, pageSize: number, categoryId?: number, keyword?: string }} params
 * @returns {Promise<{ records: Array, total: number, pageNum: number, pageSize: number }>}
 */
export function getProductList(params) {
  return request.get('/product/list', { params })
}

/**
 * 管理员商品列表（需管理员，包含待审核/已下架）
 * GET /api/product/admin/list
 * @param {{ pageNum: number, pageSize: number, categoryId?: number, keyword?: string, status?: number }} params
 */
export function getAdminProductList(params) {
  return request.get('/product/admin/list', { params })
}

/**
 * 商品详情（公开）
 * GET /api/product/{id}
 * @param {number|string} id
 * @returns {Promise<Object>}
 */
export function getProductDetail(id) {
  return request.get(`/product/${id}`)
}

/**
 * 发布商品（需登录）
 * POST /api/product
 * @param {{ title: string, description: string, price: number, originalPrice?: number, condition: number, categoryId: number, images: string }} data
 */
export function publishProduct(data) {
  return request.post('/product', data)
}

/**
 * 我的发布（需登录）
 * GET /api/product/mine?pageNum=1&pageSize=12
 * @param {{ pageNum: number, pageSize: number, status?: number }} params
 * @returns {Promise<{ records: Array, total: number, pageNum: number, pageSize: number }>}
 */
export function getMyProducts(params) {
  return request.get('/product/mine', { params })
}

/**
 * 更新商品（需登录，只有卖家能改）
 * PUT /api/product/{id}
 * @param {number|string} id
 * @param {Object} data
 */
export function updateProduct(id, data) {
  return request.put(`/product/${id}`, data)
}

/**
 * 卖家下架商品
 * PUT /api/product/{id}/off
 * @param {number|string} id
 */
export function offShelfProduct(id) {
  return request.put(`/product/${id}/off`)
}

/**
 * 管理员下架违规商品
 * PUT /api/product/admin/{id}/off
 * @param {number|string} id
 */
export function adminOffProduct(id) {
  return request.put(`/product/admin/${id}/off`)
}

/**
 * 管理员审核通过商品（待审核 → 上架中）
 * PUT /api/product/admin/{id}/approve
 * @param {number|string} id
 */
export function approveProduct(id) {
  return request.put(`/product/admin/${id}/approve`)
}
