// 后端文件资源基地址（商品图片等静态资源）
// 开发环境默认指向本地后端；生产构建时在 .env.production 中留空，表示与页面同域（由 Nginx 反代）
export const fileBaseUrl = import.meta.env.VITE_FILE_BASE_URL ?? 'http://localhost:1236'
