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

2026-12-04：缺陷汇总卡片改为质量缺陷分布，展示前四类及其他缺陷的数量和占比，圆环中心展示缺陷总量（大数以万展示，悬浮中心可看完整总量），圆环保持共享尺寸。完整明细不合并类别。19项单测、构建及上线浏览器验证通过：1920px视口圆环120px，与安灯一致，列表5行，鼠标悬浮提示正常。发布版本quality-distribution-20261204-034342。

## 发布版本与浏览器缓存

每次 npm run build 自动生成唯一构建版本，同时嵌入前端并输出 dist/version.json；发布时必须将整个 dist 一起部署。无需手工修改版本号。
页面启动、每60秒及切回窗口时检查 version.json，发现不同版本后提示“刷新更新”，由用户点击更新，避免强制刷新打断操作。
Nginx 对入口HTML和 version.json 设置 no-store/no-cache，并关闭入口的 ETag及If-Modified-Since判断，避免同大小或相同文件时间导致误返回304。带哈希的 /assets/ 长期缓存。
服务器配置参考同级 API 项目的 deploy/kzpanel.conf，后续部署须保留该缓存策略。已在本功能发布前打开的页面，需要先普通刷新一次才能启用版本检测。
