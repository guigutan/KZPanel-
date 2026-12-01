# KZ Panel 公开制造报表

访问者无需登录。11个看板入口支持独立URL `/reports/看板ID`，原 `/reports/heyuan` 自动转到442。

## 运行

Node24，npm ci。复制 .env.example 为 .env.local，在服务器填写 SMOM_PUBLIC_USER 和 SMOM_PUBLIC_PASSWORD（现有只读服务账号，不是前端环境变量）。npm run dev 用于开发；npm run build 后 npm start 用于发布，同时托管静态文件和只读代理。静态dist单独发布不足以取数，必须同源转发 /public-reports/ 到该代理。默认仅监听127.0.0.1，由现有站点反向代理发布；如需改监听范围，使用HOST显式配置。

浏览器无密码、Ticket及登录调用。服务器仅开放catalog中11个ID和六个固定只读报表方法，禁止自定义ApiType、Method或查询参数；30秒共享缓存，同请求合并，Ticket过期重登，登录异常不泄露上游信息。MES后端和数据库没有修改。任何能访问此站点的人都能浏览这些报表。

## 范围

442 河源制造一部2810；452坪山制造一部1010；460长沙制造二部2220；459长沙制造一部2210；458沙井制造一部1070/2010；453坪山制造二部1020；450/449/448河源换向器制造三/二/一部2710；456惠阳制造一部2910。
446原发布配置错误引用制造一部，经用户确认改为“河源工厂制造三部”，无硬编码工厂限制，由后端GetMrps2按部门精确匹配组织代码。

## 验证

npm run build；npm test；npm run test:e2e。所有手写逻辑为TS，Vue脚本lang=ts。TypeScript7用于TS检查，稳定vue-tsc暂需typescript-vue6兼容别名检查模板。测试不需要浏览器登录，服务器需预先配置账号。软件下载/文档尚未接入。

2026-11-27验证：11个看板直链逐个访问真实接口成功，无浏览器登录，三端布局、产量明细、禁止非白名单方法及响应不含Ticket均通过；5个单元测试通过。当前本机预览使用临时进程环境中的授权账号，重启或发布后需按.env.example在服务器配置账号。

## 生产报表-汇总与明细

入口 /production/summary，平台服务→生产报表。默认2830，可切换已开放的10个工厂。复用SIE.MES.PlanDispathReportsVer3.ProductionReportController.Fetch/GetDetails，保留未关闭工单、排程/派工点、有效任务、正数明细等规则，12项汇总和各自列完全对应原报表。工单/产品/型号/工序精确匹配，计划开始时间可选。分页在服务端执行，导出仅当前页，页面图表不对全量明细作额外查询。

新增MES文件：Modules/SMES/MES/SIE.MES/PlanDispathReportsVer3/ProductionReportApiController.cs。集团GetProductionReport按总控配置转发工厂GetProductionReportLocal，后者按FactoryCode取得库存组织，并在finally恢复上下文。工厂入口按现有SmomControlHepler无Ticket约定标AllowAnonymous，仅提供该报表只读查询。没有数据库改动，没有改动原BS报表或Module.cs。

部署：需要在集团及所使用子工厂更新SIE.MES.dll并重启对应API服务；前端npm run build后重启公开代理。新接口未发布之前会明确显示接口暂不可用，不生成模拟数据。集团服务账号沿用服务器环境变量。图表包含阶段柱状、派工环形、质量横条、排程横条与当前页明细柱状；不同阶段不按同一数量流转解释。未报工汇总保留负差额，而明细只显示正差额，遵循原实现。工单总数量为工单计划数量合计，非工单张数。

## 2026-11-30 Ubuntu部署

访问地址：http://172.17.12.224:5173/。服务器Ubuntu24.04，Node24.22.3官方LTS独立安装在/opt/kzpanel/node（官方SHA256已验证），未修改系统全局Node。

- 发布目录：/opt/kzpanel/releases/（按时间命名），/opt/kzpanel/current链接到当前版本。
- Nginx站点：/etc/nginx/conf.d/kzpanel.conf，5173端口；静态页面由Nginx提供，两个/public-*接口代理至127.0.0.1:5175。
- systemd：/etc/systemd/system/kzpanel.service，专用kzpanel用户，已启用开机启动及失败重启。
- 服务器账号配置：/etc/kzpanel.env，root所有、权限600；不在静态目录，不包含在发布包。日志不输出凭据。当前沿用用户授权的服务登录账号。
- 运维：sudo systemctl status kzpanel；sudo systemctl restart kzpanel；sudo journalctl -u kzpanel -n 100；Nginx访问日志/var/log/nginx/kzpanel_access.log。
- 现有80/2020/8080站点配置未修改，仅nginx -t通过后reload。
- 运行时部署仅需要dist、server、src/catalog.ts、src/production.ts及纯JS依赖zod；服务器无需安装Vite/编译器。手写代码仍为TS，由Node24运行。
- 已实测：页面及深层路由200，河源制造一部六个实际报表接口200，2830生产报表汇总接口200，非法方法404，/.env.local403。
