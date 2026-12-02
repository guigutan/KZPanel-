# KZPanel

Vue 3 + TypeScript 的公开制造看板与生产报表。无需浏览者登录。

## 本地开发

1. 同级目录 KZPanel‌API 中执行 `npm ci`，配置其 `.env` 后 `npm run dev`。
2. 本项目执行 `npm ci`、`npm run dev`。前端 Vite 转发 /public-reports 和 /public-production 到本地 NestJS 5176。
3. `npm run build` 构建；`npm test` 单元测试；`npm run test:e2e` 浏览器测试（需启动后端）。

全部手写源码为 TypeScript 或 Vue lang=ts。共享 Zod Schema 在同级 API 项目的 packages/contracts 中，前端通过 @contracts 导入。无 SIE 账号、密码或旧 SIE 接口调用。原 server/public-api.ts 和 server/index.ts 已移除。

## 部署

公开地址 http://172.17.12.224:5173 ，Nginx 提供静态文件并转发同源查询到独立 NestJS 服务。后端只监听回环地址。后端服务、查询口径、Schema 和部署说明见同级 KZPanel‌API/README.md。
前端保留现有十一部门下拉切换、生产报表图表/明细页签、分页、响应式布局。
