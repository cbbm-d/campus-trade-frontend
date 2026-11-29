# 校园二手交易平台 · 前端

基于 **Vue 3 + Vite + Element Plus** 的校园二手交易平台前端，包含买家浏览、卖家发布/管理、管理员审核两套布局。

- 在线演示：<http://47.112.28.182>
- 后端仓库：[campus-trade-backend](https://github.com/cbbm-d/campus-trade-backend)

## 在线体验

| 角色 | 账号 | 密码 |
| --- | --- | --- |
| 普通用户 | `test123` | `123456` |
| 管理员 | `admin` | `123456` |

> 演示环境为 HTTP 访问（域名备案中），请勿使用重要密码。

## 页面

| 路由 | 页面 | 说明 |
| --- | --- | --- |
| `/` | 首页 | 商品列表、分类筛选、关键词搜索、分页 |
| `/product/:id` | 商品详情 | 商品信息、卖家信息、联系卖家 / 我想要 |
| `/publish` | 发布闲置 | 图片上传、AI 生成描述、AI 智能估价 |
| `/mine` | 我的闲置 | 按状态查看、上下架、重新提交审核、编辑 |
| `/profile` | 个人信息 | 基本资料展示与修改 |
| `/assistant` | AI 助手 | 流式对话、历史会话切换 |
| `/auth/login` | 登录 | JWT 登录 |
| `/auth/register` | 注册 | 用户注册 |
| `/back/products` | 商品审核 | 管理员审核、平台下架 |
| `/back/category` | 分类管理 | 管理员分类增删改、启停 |

## 技术栈

- Vue 3（`<script setup>` 组合式 API）、Vue Router
- Vite 构建、Element Plus 组件库
- Axios（拦截器统一处理 token、响应解包、401 跳转）
- 原生 `fetch` + `ReadableStream` 实现 SSE 流式解析
- ESLint

## 功能亮点

- **SSE 流式输出**：AI 对话接口要求携带 `token` 请求头，浏览器原生 `EventSource` 无法设置请求头，因此改用 `fetch` 手动读取流并逐块解析，实现打字机效果、中途停止与异常兜底。
- **权限路由**：`requiresAdmin` 路由守卫拦截后台页面，未登录跳转登录页，非管理员跳回首页。
- **发布链路 AI 集成**：AI 生成商品描述一键回填；AI 估价结果用正则提取建议价格（兼容 `建议售价：¥12`、`¥12`、`9-15 元` 三种格式）回填售价。
- **统一请求层**：Axios 实例统一注入 token、解包 `Result`、处理业务错误码；AI 描述/估价单独放宽超时（60s），避免大模型响应慢导致超时。
- **状态与空态**：全站统一的 loading、空数据、错误提示与响应式栅格。

## 本地运行

环境要求：Node.js 18+、npm

```bash
npm install
npm run dev
```

开发服务器会把 `/api` 代理到后端 `http://localhost:1236`（见 `vite.config.js`），启动后端后即可联调。

## 构建

```bash
npm run build
```

产物输出到 `dist/`，由 Nginx 托管；`/api` 与 `/uploads` 反向代理到后端。

## 环境变量

| 变量 | 说明 |
| --- | --- |
| `VITE_FILE_BASE_URL` | 图片资源前缀。生产环境留空表示使用相对路径，由 Nginx 反向代理 `/uploads` |

## 目录结构

```text
src
├── api           # 接口封装（user / product / category / file / ai）
├── components    # 公共组件
├── config        # 运行时配置（文件资源前缀等）
├── router        # 路由与权限守卫
├── utils         # Axios 实例、工具函数
└── views
    ├── admin     # 分类管理、商品审核
    ├── auth      # 登录、注册
    └── user      # 首页、详情、发布、我的闲置、个人中心、AI 助手
```

## 部署

前端构建产物通过 Nginx 托管，完整容器化编排见后端仓库的 `deploy/` 目录（Nginx + MySQL + Spring Boot，含 SSE 与 `/uploads` 代理配置）。
