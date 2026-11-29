import request from '@/utils/request'

/**
 * 通用文件上传
 * POST /api/file/upload
 * 注意：该接口不在契约清单中，按需求约定接入
 * @param {File} file
 * @param {string} businessType PRODUCT / AVATAR
 * @param {(percent: number) => void} [onProgress]
 * @returns {Promise<{ filePath: string }>}
 */
function uploadFile(file, businessType, onProgress) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('businessType', businessType)

  return request.post('/file/upload', formData, {
    onUploadProgress: (event) => {
      if (event.total && onProgress) {
        onProgress(Math.round((event.loaded * 100) / event.total))
      }
    }
  })
}

/**
 * 上传商品图片
 * @param {File} file
 * @param {(percent: number) => void} [onProgress]
 */
export function uploadProductImage(file, onProgress) {
  return uploadFile(file, 'PRODUCT', onProgress)
}

/**
 * 上传头像
 * @param {File} file
 * @param {(percent: number) => void} [onProgress]
 */
export function uploadAvatar(file, onProgress) {
  return uploadFile(file, 'AVATAR', onProgress)
}
