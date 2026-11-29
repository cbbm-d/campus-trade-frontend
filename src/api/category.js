import request from '@/utils/request'

/**
 * 公开分类列表
 * GET /api/category/list
 * @returns {Promise<Array<{ id: number, name: string, icon: string, sort: number }>>}
 */
export function getCategoryList() {
  return request.get('/category/list')
}

/**
 * 管理员分类列表
 * GET /api/category/admin/list
 * @returns {Promise<Array<{ id: number, name: string, icon: string, sort: number, status: number }>>}
 */
export function getAdminCategoryList() {
  return request.get('/category/admin/list')
}

/**
 * 新增分类
 * POST /api/category/admin/add
 * @param {{ name: string, icon?: string, sort?: number }} data
 */
export function addCategory(data) {
  return request.post('/category/admin/add', data)
}

/**
 * 更新分类
 * PUT /api/category/admin/{id}
 * @param {number} id
 * @param {{ name: string, icon?: string, sort?: number }} data
 */
export function updateCategory(id, data) {
  return request.put(`/category/admin/${id}`, data)
}

/**
 * 启用 / 禁用分类
 * PUT /api/category/admin/{id}/toggle
 * @param {number} id
 */
export function toggleCategory(id) {
  return request.put(`/category/admin/${id}/toggle`)
}

/**
 * 删除分类
 * DELETE /api/category/admin/{id}
 * @param {number} id
 */
export function deleteCategory(id) {
  return request.delete(`/category/admin/${id}`)
}
